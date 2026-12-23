// Retentions and sources for the tracker. Add a team's names to data/tracker.json when they are announced.
import data from '../data/tracker.json';
export const updated=data.updated;
export const retainedBy=slug=>(data.retained[slug]||[]).map(p=>({...p,source:data.sources[p.source]}));
export const signingSource=name=>data.sources[data.signingSource[name]];
