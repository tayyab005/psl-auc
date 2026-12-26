// Which openly licensed photo suits a story. Only names in data/news-images.json have one.
// A story can set "image" to a name from that list, or to false for no photo.
export function imageFor(a, library) {
  if (a.image === false) return null;
  if (a.image && library[a.image]) return {name: a.image, ...library[a.image]};
  const at = (text, name) => { const i = String(text || '').indexOf(name); return i < 0 ? Infinity : i; };
  // the player named first in the headline, else in the summary
  for (const text of [a.title, a.summary]) {
    const found = Object.keys(library).map(n => [at(text, n), n]).filter(x => x[0] !== Infinity).sort((x, y) => x[0] - y[0])[0];
    if (found) return {name: found[1], ...library[found[1]]};
  }
  return null;
}
