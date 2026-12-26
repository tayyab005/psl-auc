// Opens one pull request for each story that news-bot.mjs wrote.
import fs from 'fs';
import {execFileSync} from 'child_process';
const run = (cmd, args) => execFileSync(cmd, args, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']});
const found = JSON.parse(fs.readFileSync(process.env.NEWS_LIST, 'utf8'));
// stop a headline from notifying GitHub users or linking issues
const safe = s => s.replace(/@/g, '@\u200b').replace(/#(?=\d)/g, '#\u200b');
const base = run('git', ['rev-parse', 'HEAD']).trim();
const saved = new Map(found.map(f => [f.file, fs.readFileSync(f.file, 'utf8')]));
for (const f of found) fs.rmSync(f.file);
let failed = 0;
for (const f of found) {
  const branch = 'news/' + f.id, a = f.article, title = `News${f.label ? ` (${f.label})` : ''}: ${safe(a.title)}`;
  try {
    run('git', ['checkout', '-q', '-B', branch, base]);
    fs.writeFileSync(f.file, saved.get(f.file));
    run('git', ['add', f.file]);
    run('git', ['commit', '-q', '-m', title]);
    run('git', ['push', '-q', '-f', 'origin', branch]);
    run('gh', ['pr', 'create', '--head', branch, '--base', 'main', '--title', title, '--body',
      `${f.note ? `> **${safe(f.note)}**\n\n` : ''}## ${safe(a.title)}\n\n_${safe(a.summary)}_\n\n${a.body.map(safe).join('\n\n')}\n\n---\n**Merge** to publish, **close** to reject. Check names and figures first.${f.photo ? `\n\nPhoto: ${f.photo.name}, ${safe(f.photo.artist)} (${f.photo.license}), [source](${f.photo.page}). Set "image" to false to publish without it.` : ''}\n\nReference: [${safe(a.sources[0].name)}](${a.sources[0].url}) · ${a.date}\nHeadline: ${safe(f.headline)}`]);
    console.log('opened', title);
  } catch (e) { failed++; console.log('could not open', title, e.message.split('\n')[0]); }
  run('git', ['checkout', '-q', '--detach', base]);
}
if (failed) process.exit(1);
