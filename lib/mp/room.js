// Cloudflare side of multiplayer: one Durable Object holds each room, one more keeps count of rooms.
// Sockets use hibernation, so a quiet room costs nothing; alarms drive the clock.
import {DurableObject} from 'cloudflare:workers';
import * as E from './engine.js';

const MAX_ROOMS=500,PER_PERSON=2,PER_ADDRESS=10,FULL='You can be in 2 rooms at a time. Leave one of them first.',CODE='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});

export class Lobby extends DurableObject{
  // rooms: code -> {until, ip}.  seats: a person's device code -> {room code: until}
  async load(){
    const now=Date.now(),rooms=(await this.ctx.storage.get('rooms'))||{},seats=(await this.ctx.storage.get('seats'))||{};
    for(const[c,r]of Object.entries(rooms))if(now>(r.until??r))delete rooms[c];
    for(const[k,held]of Object.entries(seats)){for(const[c,until]of Object.entries(held))if(now>until||!rooms[c])delete held[c];if(!Object.keys(held).length)delete seats[k]}
    return{now,rooms,seats};
  }
  save(rooms,seats){return this.ctx.storage.put({rooms,seats})}
  async create(ip,key){
    const{now,rooms,seats}=await this.load(),recent=(await this.ctx.storage.get('recent'))||{};
    for(const[k,list]of Object.entries(recent)){recent[k]=list.filter(t=>now-t<600000);if(!recent[k].length)delete recent[k]}
    const mine=Object.keys(seats[key]||{});
    if(mine.length>=PER_PERSON)return{error:FULL,mine};
    if(Object.keys(rooms).length>=MAX_ROOMS)return{error:'All rooms are busy. Please try again in a little while.'};
    // several people can share one internet address, so this limit is wider than the personal one
    if(Object.values(rooms).filter(r=>r.ip===ip).length>=PER_ADDRESS||(recent[ip]||[]).length>=12)return{error:'Too many rooms from your connection. Please wait a few minutes.'};
    let code;do code=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>CODE[n%CODE.length]).join('');while(rooms[code]);
    rooms[code]={until:now+30*60000,ip};(seats[key]||={})[code]=rooms[code].until;(recent[ip]||=[]).push(now);
    await this.ctx.storage.put({rooms,seats,recent});
    return{code};
  }
  /* one person may sit in two rooms at a time; "play again" never throws anyone out */
  async claim(key,code,until,force){
    const{rooms,seats}=await this.load();
    const held=seats[key]||{},mine=Object.keys(held);
    if(!force&&!held[code]&&mine.length>=PER_PERSON)return{error:FULL,mine};
    held[code]=until;seats[key]=held;await this.save(rooms,seats);return{};
  }
  async drop(key,code){const{rooms,seats}=await this.load();if(seats[key]){delete seats[key][code];if(!Object.keys(seats[key]).length)delete seats[key]}await this.save(rooms,seats)}
  /* a finished room no longer counts against anyone */
  async free(code){const{rooms,seats}=await this.load();for(const held of Object.values(seats))delete held[code];await this.save(rooms,seats)}
  async keep(code,until){const{rooms,seats}=await this.load();rooms[code]={until,ip:rooms[code]?.ip};for(const held of Object.values(seats))if(held[code])held[code]=until;await this.save(rooms,seats)}
  async release(code){const{rooms,seats}=await this.load();delete rooms[code];for(const held of Object.values(seats))delete held[code];await this.save(rooms,seats)}
}

export class Room extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.s=null;ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}
  async load(){return this.s??=(await this.ctx.storage.get('room'))||null}
  lobby(){return this.env.LOBBY.get(this.env.LOBBY.idFromName('lobby'))}
  /* leaving from the room list, without opening the room */
  async quit(token){
    const s=await this.load();if(!s)return;
    const p=Object.values(s.players).find(x=>x.token===token);
    if(p){E.act(s,p.pid,{t:'quit'},Date.now());for(const ws of this.ctx.getWebSockets())if(this.who(ws).pid===p.pid){try{ws.close(4003,'left')}catch(e){}}await this.commit()}
    await this.lobby().drop(token,s.code);
  }
  async init(code){this.s=E.newRoom(code,Date.now());await this.save();return true}
  async fetch(request){
    const s=await this.load();
    if(request.headers.get('Upgrade')!=='websocket')return json(s?{open:true,players:Object.keys(s.players).length,phase:s.phase}:{open:false},s?200:404);
    const[client,server]=Object.values(new WebSocketPair());
    if(this.ctx.getWebSockets().length>=24)return json({error:'Too many connections.'},429);
    this.ctx.acceptWebSocket(server);
    if(!s){server.send(JSON.stringify({t:'gone'}));server.close(4004,'no room')}
    return new Response(null,{status:101,webSocket:client});
  }
  who(ws){return ws.deserializeAttachment()||{}}
  async webSocketMessage(ws,raw){
    const s=await this.load();if(!s)return ws.close(4004,'no room');
    if(typeof raw!=='string'||raw.length>2000)return;
    let m;try{m=JSON.parse(raw)}catch(e){return}
    if(!m||typeof m.t!=='string')return;
    // at most 12 messages in two seconds from one connection
    const at=this.who(ws),now=Date.now(),seen=(at.seen||[]).filter(t=>now-t<2000);
    if(seen.length>=12)return;seen.push(now);ws.serializeAttachment({...at,seen});
    if(m.t==='join'){
      if(at.pid&&s.players[at.pid])return; // one seat for each connection
      if(typeof m.token!=='string'||m.token.length<16||m.token.length>64)return;
      const known=Object.values(s.players).some(p=>p.token===m.token);
      if(s.phase!=='done'){const c=await this.lobby().claim(m.token,s.code,E.expiresAt(s));
        if(c.error){ws.send(JSON.stringify({t:'refused',error:c.error,mine:c.mine}));return ws.close(4003,'refused')}}
      const r=E.join(s,{pid:crypto.randomUUID().slice(0,8),token:m.token,name:m.name},now);
      if(r.error){if(!known)await this.lobby().drop(m.token,s.code);ws.send(JSON.stringify({t:'refused',error:r.error}));return ws.close(4003,'refused')}
      ws.serializeAttachment({pid:r.pid,seen});s.touched=now;
    }else{
      if(!at.pid||!s.players[at.pid])return;
      const me=s.players[at.pid].token,target=m.t==='kick'?s.players[m.pid]?.token:null;
      const r=E.act(s,at.pid,m,now);
      if(r.error){ws.send(JSON.stringify({t:'error',error:r.error}));return}
      if(m.t==='quit')await this.lobby().drop(me,s.code);
      if(r.removed&&target)await this.lobby().drop(target,s.code);
      if(r.removed)for(const other of this.ctx.getWebSockets())if(this.who(other).pid===r.removed){other.send(JSON.stringify({t:'refused',error:'The host removed you from this room.'}));other.close(4003,'removed')}
    }
    await this.commit();
  }
  async webSocketClose(ws){await this.drop(ws)}
  async webSocketError(ws){await this.drop(ws)}
  async drop(ws){
    const s=await this.load(),{pid}=this.who(ws);try{ws.close(1000,'bye')}catch(e){}
    if(!s||!pid||this.ctx.getWebSockets().some(o=>o!==ws&&this.who(o).pid===pid&&o.readyState===1))return;
    E.leave(s,pid,Date.now());await this.commit(ws);
  }
  async save(){
    const s=this.s,now=Date.now();
    await this.ctx.storage.put('room',s);
    // wake for the next thing in the auction, or to clear the room away
    const ends=E.expiresAt(s),next=E.wakeAt(s,now);
    if(s.kept!==ends){s.kept=ends;await this.ctx.storage.put('room',s);await this.lobby().keep(s.code,ends)}
    if(s.phase==='done'&&!s.freed){s.freed=true;await this.ctx.storage.put('room',s);await this.lobby().free(s.code)}
    else if(s.phase!=='done'&&s.freed){s.freed=false;await this.ctx.storage.put('room',s);for(const p of Object.values(s.players))await this.lobby().claim(p.token,s.code,ends,true)}
    await this.ctx.storage.setAlarm(Math.max(now+200,next?Math.min(next,ends):ends));
  }
  async commit(skip){
    await this.save();
    const now=Date.now();
    for(const ws of this.ctx.getWebSockets()){
      const{pid}=this.who(ws);
      if(ws===skip||!pid||!this.s.players[pid])continue;
      try{ws.send(JSON.stringify({t:'state',s:E.view(this.s,pid,now)}))}catch(e){}
    }
  }
  async alarm(){
    const s=await this.load();if(!s)return;
    const now=Date.now();
    if(now>=E.expiresAt(s)){
      for(const ws of this.ctx.getWebSockets()){try{ws.send(JSON.stringify({t:'gone'}));ws.close(4004,'closed')}catch(e){}}
      await this.lobby().release(s.code);
      this.s=null;await this.ctx.storage.deleteAll();return;
    }
    if(E.tick(s,now))await this.commit();else await this.save();
  }
}

/* /api/mp/create and /api/mp/room/CODE */
export async function api(request,env){
  const url=new URL(request.url);
  // only our own pages may open rooms or sockets
  const origin=request.headers.get('Origin');
  if(origin&&new URL(origin).host!==url.host)return json({error:'Not allowed.'},403);
  if(!env.ROOM||!env.LOBBY)return json({error:'Multiplayer is not available here.'},503);
  const body=request.method==='POST'?await request.json().catch(()=>null):null;
  const token=typeof body?.token==='string'&&body.token.length>=16&&body.token.length<=64?body.token:'';
  if(url.pathname==='/api/mp/leave'&&request.method==='POST'){
    if(!token||!/^[A-Z2-9]{5}$/.test(body.code))return json({error:'Bad request.'},400);
    await env.ROOM.get(env.ROOM.idFromName(body.code)).quit(token);
    await env.LOBBY.get(env.LOBBY.idFromName('lobby')).drop(token,body.code);
    return json({});
  }
  if(url.pathname==='/api/mp/create'&&request.method==='POST'){
    if(!token)return json({error:'Bad request.'},400);
    const r=await env.LOBBY.get(env.LOBBY.idFromName('lobby')).create(request.headers.get('CF-Connecting-IP')||'local',token);
    if(r.error)return json(r,429);
    await env.ROOM.get(env.ROOM.idFromName(r.code)).init(r.code);
    return json(r);
  }
  const m=url.pathname.match(/^\/api\/mp\/room\/([A-Z2-9]{5})$/);
  if(m&&request.method==='GET')return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(request);
  return json({error:'Not found.'},404);
}
