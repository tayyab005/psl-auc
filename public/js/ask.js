/* Our own yes or no box, in the site's look, in place of the browser's grey pop-up.
   psl12Ask(question,{title,yes,no,only}) gives a promise: true for yes. only:true shows one button. */
(function(){
function ask(question,opt={}){
  return new Promise(done=>{
    if(typeof document==='undefined')return done(false);
    document.querySelector('.ask-back')?.dispatchEvent(new Event('ask-close'));
    if(!document.getElementById('ask-css')){const s=document.createElement('style');s.id='ask-css';s.textContent=
      '.ask-back{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.72)}'+
      '.ask-box{width:100%;max-width:360px;padding:20px 18px 16px;border-radius:20px;text-align:center;color:#e2e8f0;background:#07100c;border:2px solid #22E584;box-shadow:0 24px 70px rgba(0,0,0,.85);font:500 14px/1.45 Inter,system-ui,sans-serif}'+
      '.ask-box h2{margin:0 0 8px;font:900 18px "Space Grotesk",system-ui,sans-serif;color:#fff}.ask-box p{margin:0 0 16px}.ask-box div{display:flex;gap:8px}'+
      'html body .ask-box button{flex:1;min-width:0;min-height:46px;margin:0;padding:0 10px;border-radius:13px;font:800 14px "Space Grotesk",system-ui,sans-serif;cursor:pointer;box-shadow:none}'+
      'html body .ask-box .ask-no{color:#fff;background:#12241b;border:1px solid rgba(255,255,255,.25)}html body .ask-box .ask-yes{color:#03120C;background:#22E584;border:0}';
      document.head.append(s)}
    const back=document.createElement('div'),before=document.activeElement;back.className='ask-back';
    const box=document.createElement('div');box.className='ask-box';box.setAttribute('role','alertdialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','ask-t');box.setAttribute('aria-describedby','ask-q');
    const h=document.createElement('h2');h.id='ask-t';h.textContent=opt.title||'Are you sure?';
    const p=document.createElement('p');p.id='ask-q';p.textContent=question;
    const row=document.createElement('div');
    const button=(cls,text,value)=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.addEventListener('click',()=>close(value));row.append(b);return b};
    const no=opt.only?null:button('ask-no',opt.no||'Cancel',false),yes=button('ask-yes',opt.yes||'Yes',true);
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();close(false)}
      else if(e.key==='Tab'){e.preventDefault();(document.activeElement===yes&&no?no:yes).focus()}
      else if(e.key!=='Enter')e.stopPropagation()}; // the auction's B, P and space keys wait
    function close(value){removeEventListener('keydown',key,true);back.remove();before?.focus?.();done(value)}
    back.addEventListener('ask-close',()=>close(false));
    back.addEventListener('click',e=>{if(e.target===back)close(false)});
    box.append(h,p,row);back.append(box);document.body.append(back);addEventListener('keydown',key,true);(no||yes).focus();
  });
}
if(typeof module!=='undefined'&&module.exports)module.exports=ask;else window.psl12Ask=ask;
})();
