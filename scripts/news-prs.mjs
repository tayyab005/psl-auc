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
      `${f.note ? `> **${safe(f.note)}**\n\n` : ''}**${safe(a.title)}**\n\n${safe(a.summary)}\n\n${a.body.map(safe).join('\n\n')}\n\n---\nHeadline: ${safe(f.headline)}\nSource: ${safe(a.sources[0].name)} ${a.sources[0].url}\nDate: ${a.date}\n\nCheck names and figures against the source.\n\n- **Merge** to publish.\n- **Close** to reject; it will not be offered again.`]);
    console.log('opened', title);
  } catch (e) { failed++; console.log('could not open', title, e.message.split('\n')[0]); }
  run('git', ['checkout', '-q', '--detach', base]);
}
if (failed) process.exit(1);
