// The picture at the top of a story: an openly licensed photo with its credit,
// or our own banner with the crests of the teams it is about.
import {imageFor} from '../lib/news-image.mjs';
import library from '../data/news-images.json';
import {teams} from '../lib/data';
import {crest} from './cards';
export const photoOf=a=>imageFor(a,library);
export default function NewsArt({a,small}){
  const photo=photoOf(a),text=[a.title,a.summary].join(' ');
  if(photo)return <figure className={small?'nw-art small':'nw-art'}><img src={photo.file} alt={photo.name} width={photo.w} height={photo.h} loading={small?'lazy':undefined}/>
    {!small&&<figcaption>{photo.name}. Photo: <a href={photo.page} rel="nofollow noopener">{photo.artist}</a>, {photo.licenseUrl?<a href={photo.licenseUrl} rel="nofollow noopener">{photo.license}</a>:photo.license}, via Wikimedia Commons (resized).</figcaption>}</figure>;
  const about=teams.filter(t=>text.includes(t.name)).slice(0,3),shown=about.length?about:[];
  return <div className={small?'nw-art nw-own small':'nw-art nw-own'} style={{'--a':shown[0]?.color||'#0e6b45','--b':shown[1]?.color||'#06251a'}} aria-hidden="true">
    {shown.length?shown.map(t=><img key={t.slug} src={crest(t.name)} alt="" loading="lazy"/>):<img src="/logo.svg" alt="" loading="lazy"/>}</div>;
}
