import Crumbs from '../../components/Crumbs';
import groups from '../../public/features.json';
export const metadata={title:'Features: PSL mock auction, news, teams and players | PSL Fan Zone',description:'Everything PSL Fan Zone offers: solo and multiplayer mock auction, planner, assistant, My XI, news, retention tracker and player comparison.',alternates:{canonical:'/features'}};
export default function P(){
  return <><Crumbs trail={[['Features','/features']]}/><header className="ph"><h1>Features</h1><p>Everything here is free, with no sign-up.</p></header>
    <div className="ft-grid">{groups.map(g=><section key={g.title}><h2>{g.title}</h2>{g.items.map(([name,line,href])=><a key={name} href={href}><b>{name}</b><span>{line}</span></a>)}</section>)}</div>
    <section id="install" className="doc"><h2>Install the app</h2><p>On Android or a computer, use the Install button at the foot of the page or your browser menu. On iPhone or iPad, open the site in Safari, tap Share, then Add to Home Screen.</p></section></>;
}
