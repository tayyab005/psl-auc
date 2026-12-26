// Loads the auction room's plain scripts into a page, once each and in order.
const loaded=new Map();
const one=src=>{if(!loaded.has(src))loaded.set(src,new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{loaded.delete(src);s.remove();no(new Error(src))};document.head.append(s)}));return loaded.get(src)};
export const loadScripts=async list=>{for(const src of list)await one(src)};
export const PLANNER_SCRIPTS=['/js/worth.js','/js/score.js','/js/manager.js','/js/planner-ui.js'];
