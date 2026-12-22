import fs from 'fs';import path from 'path';
export const guides=JSON.parse(fs.readFileSync(path.join(process.cwd(),'data/guides.json'),'utf8'));
