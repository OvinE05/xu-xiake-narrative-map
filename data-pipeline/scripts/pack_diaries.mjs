// Pack only the transcriptions present in raw/, in Wikisource index order.
// Offsets count UTF-16 units in the paragraphs concatenated without whitespace.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const raw = new URL('../raw/', import.meta.url);
const data = new URL('../../frontend/public/data/', import.meta.url);
const read = file => readFileSync(file, 'utf8');
const titles = [...read(new URL('index.wikitext', raw)).matchAll(/\[\[\/([^|]+)\|/g)].map(match=>match[1]);
const books = titles.filter(title=>existsSync(new URL(title+'.txt',raw))).map(title=>{
  const lines = read(new URL(title+'.txt',raw)).split(/\r?\n/).map(line=>line.replace(/\s/g,'')).filter(Boolean);
  return {title, lines, stops:[]};
});
for (const {id,properties:p} of JSON.parse(read(new URL('anchors.geojson',data))).features) {
  const quote = p.originalQuote.replace(/\s/g,'');
  const matches = books.filter(book=>p.essayTitle.includes('《'+book.title+'》') && book.lines.join('').includes(quote));
  if (matches.length !== 1) throw Error('请检查引文出处 '+id);
  const [book] = matches;
  const start = book.lines.join('').indexOf(quote);
  book.stops.push({id,start,end:start+quote.length});
}
writeFileSync(new URL('diaries.json',data),JSON.stringify(books));
console.log(books.length,'篇，',books.reduce((sum,b)=>sum+b.stops.length,0),'处引文定位');
