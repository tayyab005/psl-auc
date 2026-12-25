// Playing XI helpers for the pages. The judging itself is public/js/score.js, shared with the auction room.
import S from '../public/js/score.js';
export const ROLE={B:'Batter',K:'Wicketkeeper',A:'All-rounder',F:'Fast bowler',S:'Spinner','?':'Role not listed'};
export const ICON={B:'bat',K:'gloves',A:'allrounder',F:'ball',S:'spin','?':'unknown'};
export const autoPick=squad=>S.bestXi(squad);
export const judge=(squad,xi)=>S.score(squad,xi);
export const teamScore=squad=>S.score(squad).total;
export const playerScore=p=>S.quality(p);
const overseas=list=>list.filter(p=>p.o).length;
const bowls=p=>'FSA'.includes(p.r);
export function checks(xi){return[
  [xi.length===11,`${xi.length}/11 picked`],
  [xi.some(p=>p.r==='K'),xi.some(p=>p.r==='K')?'Wicketkeeper in':'No wicketkeeper'],
  [xi.filter(bowls).length>=5,`${xi.filter(bowls).length} bowling options`],
  [overseas(xi)<=4,`${overseas(xi)}/4 overseas`]]}
export const verdict=(r,n)=>n<11?'Still building':r>=78?'Title favourites':r>=66?'Playoff side':r>=54?'Dark horses':'Long season ahead';
