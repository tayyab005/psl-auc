// Collects new PSL headlines and writes one draft file per story into data/news/.
// The workflow turns each file into its own pull request: merge to publish, close to reject.
// Feed text is untrusted: it is cleaned, never executed, and the site shows it as plain text.
//   node scripts/news-bot.mjs             collect and write files
//   node scripts/news-bot.mjs --dry-run   only print what it would write
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {execFileSync} from 'child_process';
import {pathToFileURL} from 'url';
import {imageFor} from '../lib/news-image.mjs';

const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', hellip: '...', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"'};
const decode = s => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] !== '#') return entities[e.toLowerCase()] ?? m;
  const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1);
  return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
});
export const clean = s => decode(decode(String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]*>/g, ' '))
  .replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, name) => (xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')) || [])[1] || '';

export function parse(xml, feedName) {
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return blocks.map(b => {
    const link = clean(tag(b, 'link')) || (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '';
    const publisher = clean(tag(b, 'source'));
    let title = clean(tag(b, 'title'));
    // aggregators add " - Publisher" to the headline
    if (publisher && title.endsWith(' - ' + publisher)) title = title.slice(0, -(publisher.length + 3));
    const text = clean((tag(b, 'content:encoded') || tag(b, 'content') || tag(b, 'description')).slice(0, 60000).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<\/p>/gi, '\n</p>'));
    return {title, text: publisher ? '' : text.slice(0, 8000), link: decode(link.trim()), source: publisher || feedName, date: new Date(clean(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated')))};
  });
}
const words = s => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(w => w.length > 3));
// two headlines that share most of their words are the same story
const same = (a, b) => { const x = words(a), y = words(b); const n = [...x].filter(w => y.has(w)).length; return n >= 3 && n / Math.min(x.size, y.size) >= 0.6; };
// the same player moving is one story however the headline puts it ("Hasan" and "Hassan" are one name)
const loose = s => s.toLowerCase().replace(/(.)\1+/g, '$1');
const MOVE = /retain|retention|sign|join|deal|contract|chose|choose|return|opt/i;
export const sameMove = (a, b, players = []) => MOVE.test(a) && MOVE.test(b) && players.some(p => loose(a).includes(loose(p)) && loose(b).includes(loose(p)));
const mentions = (title, list) => list.some(k => new RegExp(`(^|[^a-z])${k}`, 'i').test(title));

// "PSL" is also South Africa's football league. A story must not come from football, and unless
// it is from a Pakistani outlet its headline or publisher must show that it is about cricket.
export const isCricket = (i, s) => !mentions(`${i.title} ${i.source}`, s.otherSport || [])
  && (!s.cricketClues || (s.trustedFeeds || []).includes(i.source) || mentions(`${i.title} ${i.source}`, s.cricketClues));

export function choose(items, settings, known, now = Date.now()) {
  const chosen = [];
  const sorted = items.filter(i => i.title.length >= 25 && i.title.length <= 200 && /^https:\/\/[^\s"<>]+$/.test(i.link) && !isNaN(i.date)
    && now - i.date < settings.maxAgeHours * 3600e3 && mentions(i.title, settings.mustMention) && isCricket(i, settings))
    .map(i => ({...i, label: Object.keys(settings.important).find(k => mentions(i.title, settings.important[k])) || ''}))
    .sort((a, b) => !!b.label - !!a.label || /news\.google/.test(a.link) - /news\.google/.test(b.link) || b.date - a.date);
  for (const i of sorted) {
    if (chosen.length >= settings.maxPerRun) break;
    const repeat = t => sameMove(t, i.title, settings.players);
    if (known.urls.has(i.link) || known.titles.some(t => same(t, i.title)) || (known.recent || []).some(repeat) || chosen.some(c => same(c.title, i.title) || repeat(c.title))) continue;
    chosen.push(i);
  }
  return chosen;
}
export const idOf = link => crypto.createHash('sha1').update(link).digest('hex').slice(0, 10);
// With written text the article is complete. Without it, only the headline is kept and
// search engines are asked not to list the page ("thin").
export function article(item, written) {
  const slug = (written?.title || item.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '') + '-' + idOf(item.link).slice(0, 5);
  return {slug, title: written?.title || item.title, date: item.date.toISOString().slice(0, 10), draft: false, headline: item.title,
    ...(written ? {} : {thin: true}),
    summary: written?.summary || item.title,
    body: written?.body || [`${item.title} (reported by ${item.source}).`],
    sources: [{name: item.source, url: item.link}]};
}

function known(root) {
  const list = JSON.parse(fs.readFileSync(path.join(root, 'data/news.json'), 'utf8'));
  const dir = path.join(root, 'data/news');
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) list.push(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const urls = new Set(list.flatMap(a => a.sources.map(s => s.url))), titles = list.flatMap(a => [a.title, a.headline].filter(Boolean));
  // only the last two weeks count for "same move": a player can move again later
  const lately = d => Date.now() - new Date(d) < 14 * 864e5;
  const recent = list.filter(a => lately(a.date)).flatMap(a => [a.title, a.headline].filter(Boolean));
  // stories already offered, open or closed, are never offered again
  if (process.env.GH_TOKEN) {
    const prs = JSON.parse(execFileSync('gh', ['pr', 'list', '--state', 'all', '--search', 'head:news/', '--limit', '300', '--json', 'title,body,createdAt'], {encoding: 'utf8'}));
    for (const p of prs) { if (lately(p.createdAt)) recent.push(p.title.replace(/^News( \(\w+\))?: /, '')); titles.push(p.title.replace(/^News( \(\w+\))?: /, ''), ...(p.body.match(/^Headline: (.*)$/m) || []).slice(1)); for (const u of p.body.match(/https:\/\/[^\s)]+/g) || []) urls.add(u); }
  }
  return {urls, titles, recent};
}

async function main() {
  const root = process.cwd(), dry = process.argv.includes('--dry-run');
  const settings = JSON.parse(fs.readFileSync(path.join(root, 'data/news-sources.json'), 'utf8'));
  // a player's name in a headline is a cricket clue too
  const players = JSON.parse(fs.readFileSync(path.join(root, 'data/players.json'), 'utf8')).players.map(p => p.Player);
  settings.cricketClues?.push(...players);
  settings.players = players; // used to spot the same move reported twice
  const library = JSON.parse(fs.readFileSync(path.join(root, 'data/news-images.json'), 'utf8'));
  for (const name of Object.keys(library)) if (!players.includes(name)) players.push(name);
  const items = [];
  let working = 0;
  for (const feed of settings.feeds) {
    try {
      const res = await fetch(feed.url, {headers: {'User-Agent': 'news-collector/1.0'}, signal: AbortSignal.timeout(20000)});
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const got = parse((await res.text()).slice(0, 2e6), feed.name);
      console.log(`ok   ${got.length} items  ${feed.url}`);
      items.push(...got);
      if (got.length) working++;
    } catch (e) { console.log(`FAIL ${e.message}  ${feed.url}`); }
  }
  if (!working) throw new Error('No feed could be read. Check data/news-sources.json.');
  const seenFile = process.env.NEWS_SEEN, seen = seenFile && fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, 'utf8')) : [];
  const have = known(root);
  for (const u of seen) have.urls.add(u); // judged off topic earlier: do not pay to read again
  const picked = choose(items, settings, have);
  console.log(`${picked.length} new stories`);
  const ai = await import('./news-ai.mjs');
  console.log(ai.provider() ? `writing with ${ai.provider()}` : 'no AI key: headlines only');
  const out = [];
  for (const i of picked) {
    let written, note = ai.provider() ? '' : 'No AI key is saved, so this is the headline only.';
    if (ai.provider() && !dry) {
      const text = await ai.reportText(i);
      if (text.length < 300) note = 'The full report could not be read, so this is the headline only.';
      else try {
        written = await ai.write(i, text, players);
        if (written.skip) { console.log(`skip (not PSL news) ${i.title}`); seen.push(i.link); continue; }
      } catch (e) { written = undefined; note = 'The draft failed its checks (' + e.message.slice(0, 160) + '), so this is the headline only.'; }
    }
    // without a written article only retention and coaching news is worth your time
    if (!written && ai.provider() && !dry && !['Retention', 'Coach'].includes(i.label)) { console.log(`skip (could not write it) ${i.title} | ${note}`); continue; }
    const o = {id: idOf(i.link), label: i.label, note, headline: i.title, file: `data/news/${i.date.toISOString().slice(0, 10)}-${idOf(i.link)}.json`, article: article(i, written)};
    const photo = written && imageFor(o.article, library);
    if (photo) { o.article.image = photo.name; o.photo = photo; }
    out.push(o);
    console.log(`- ${o.label ? `[${o.label}] ` : ''}${o.article.title} (${i.source})${note ? ' | ' + note : ''}`);
    if (!dry) fs.writeFileSync(path.join(root, o.file), JSON.stringify(o.article, null, 1) + '\n');
  }
  if (seenFile && !dry) fs.writeFileSync(seenFile, JSON.stringify(seen.slice(-500)));
  if (!dry) fs.writeFileSync(process.env.NEWS_LIST || path.join(root, 'news-found.json'), JSON.stringify(out));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(e => { console.error(e.message); process.exit(1); });
