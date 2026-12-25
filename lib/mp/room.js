// Cloudflare side of multiplayer: one Durable Object holds each room, one more keeps count of rooms.
// Sockets use hibernation, so a quiet room costs nothing; alarms drive the clock.
import {DurableObject} from 'cloudflare:workers';
import * as E from './engine.js';

const MAX_ROOMS=500,PER_ADDRESS=5,CODE='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const json=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});

export class Lobby extends DurableObject{
  async create(ip){
    const now=Date.now(),rooms=(await this.ctx.storage.get('rooms'))||{},recent=(await this.ctx.storage.get('recent'))||{};
    // each room's entry is when it expires and who made it
    for(const[c,r]of Object.entries(rooms))if(now>(r.until??r))delete rooms[c];
    for(const[k,list]of Object.entries(recent)){recent[k]=list.filter(t=>now-t<600000);if(!recent[k].length)delete recent[k]}
    if(Object.keys(rooms).length>=MAX_ROOMS)return{error:'All rooms are busy. Please try again in a little while.'};
    if(Object.values(rooms).filter(r=>r.ip===ip).length>=PER_ADDRESS)return{error:'You already have several rooms open. Use one of them, or try again later.'};
    if((recent[ip]||[]).length>=6)return{error:'You have made several rooms. Please wait a few minutes.'};
    let code;do code=Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>CODE[n%CODE.length]).join('');while(rooms[code]);
    rooms[code]={until:now+30*60000,ip};(recent[ip]||=[]).push(now);
    await this.ctx.storage.put({rooms,recent});
    return{code};
  }
  async keep(code,until){const rooms=(await this.ctx.storage.get('rooms'))||{};rooms[code]={until,ip:rooms[code]?.ip};await this.ctx.storage.put('rooms',rooms)}
  async release(code){const rooms=(await this.ctx.storage.get('rooms'))||{};delete rooms[code];await this.ctx.storage.put('rooms',rooms)}
}

export class Room extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.s=null;ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}
  async load(){return this.s??=(await this.ctx.storage.get('room'))||null}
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
      const r=E.join(s,{pid:crypto.randomUUID().slice(0,8),token:m.token,name:m.name},now);
      if(r.error){ws.send(JSON.stringify({t:'refused',error:r.error}));return ws.close(4003,'refused')}
      ws.serializeAttachment({pid:r.pid,seen});s.touched=now;
    }else{
      if(!at.pid||!s.players[at.pid])return;
      const r=E.act(s,at.pid,m,now);
      if(r.error){ws.send(JSON.stringify({t:'error',error:r.error}));return}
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
    if(s.kept!==ends){s.kept=ends;await this.ctx.storage.put('room',s);await this.env.LOBBY.get(this.env.LOBBY.idFromName('lobby')).keep(s.code,ends)}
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
      await this.env.LOBBY.get(this.env.LOBBY.idFromName('lobby')).release(s.code);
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
  if(url.pathname==='/api/mp/create'&&request.method==='POST'){
    const r=await env.LOBBY.get(env.LOBBY.idFromName('lobby')).create(request.headers.get('CF-Connecting-IP')||'local');
    if(r.error)return json(r,429);
    await env.ROOM.get(env.ROOM.idFromName(r.code)).init(r.code);
    return json(r);
  }
  const m=url.pathname.match(/^\/api\/mp\/room\/([A-Z2-9]{5})$/);
  if(m&&request.method==='GET')return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(request);
  return json({error:'Not found.'},404);
}
