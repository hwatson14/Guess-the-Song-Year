import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileDatabase} from './song_database.mjs';
import {catalogueEngine} from './catalogue_runtime.mjs';
const db=JSON.parse(fs.readFileSync('data/song-database.json','utf8'));
const cat=JSON.parse(fs.readFileSync('data/catalogue.json','utf8'));
const manifest=JSON.parse(fs.readFileSync('data/modes.json','utf8'));
const ledger=JSON.parse(fs.readFileSync('verification/bangers-v3-implementation.json','utf8'));
assert.deepEqual(compileDatabase(db,manifest),cat);
assert.equal(manifest.modes.bangers.status,'preview');
assert.equal(manifest.modes.bangers.yearBasis,'release');
assert.deepEqual(Object.keys(manifest.modes).slice(0,2),['greatest','bangers'],'Bangers must be easy to find in the mode picker');
assert.equal(ledger.proposedHeadliners,110);
assert.equal(ledger.included.length,102);
assert.equal(ledger.newMasterIds.length,40);
assert.equal(ledger.held.length,8);
const rows=Object.values(cat.modes.bangers||{}).flat();
const v4=JSON.parse(fs.readFileSync('verification/bangers-v4.json','utf8'));
assert.equal(v4.additions.length,207);
assert.equal(rows.length,103+v4.additions.length);
assert.ok(rows.length>=300);
const byId=new Map(rows.map(row=>[row.songId,row]));
const expected=new Set([...ledger.included.map(x=>x.songId),'song_15fb77d7a64343999f05']);
for(const item of v4.additions){
  const matches=rows.filter(r=>r.title===item.title&&r.artist===item.artist);
  assert.equal(matches.length,1,item.title);
  const row=matches[0],master=db.songs[row.songId];
  if(item.songId)assert.equal(row.songId,item.songId);
  assert.ok(!expected.has(row.songId),'Repeated identity '+row.title);
  expected.add(row.songId);
  assert.equal(row.year,item.year);
  assert.equal(row.year,master.release.answerYear);
  assert.equal(row.evidenceState,'externally_observed');
  assert.ok(row.sourceUrl.startsWith('https://')&&master.release.claims.some(c=>c.year===row.year&&c.sourceUrl===row.sourceUrl));
}
assert.deepEqual(new Set(byId.keys()),expected);
for(const c of v4.changes){
  const song=db.songs[c.songId];
  assert.equal(song.release.answerYear,c.year);
  assert.equal(byId.get(c.songId).year,c.year);
  assert.ok(song.release.claims.some(r=>r.sourceUrl===c.sourceUrl&&r.year===c.year));
  if(c.previous!=null&&c.previous!==c.year)assert.ok(song.release.rejectedClaims.some(r=>r.year===c.previous));
}
assert.ok(cat.modes.greatest[1988].some(s=>s.songId===v4.greatestBackfill&&s.artist==='The Proclaimers'));
assert.ok(cat.modes.number1_us[1999].some(s=>s.artist==='Cher'&&s.year===1999));
assert.equal(rows.find(r=>r.title==='Take on Me').year,1985);
assert.equal(rows.find(r=>r.title==='Dancing in the Moonlight').year,2000);
assert.equal(new Set(rows.map(x=>x.songId)).size,rows.length);
assert.ok(rows.some(x=>x.songId==='song_15fb77d7a64343999f05'&&x.title==='I Love It'&&x.artist==='Icona Pop feat. Charli XCX'&&x.year===2012),'Requested Icona Pop track missing or incorrect');
for(const x of ledger.included){
 const master=db.songs[x.songId],selected=rows.find(r=>r.songId===x.songId);
 assert.ok(master&&selected);
 assert.equal(selected.year,master.release.answerYear);
 assert.equal(selected.year,v4.changes.find(c=>c.songId===x.songId)?.year??x.answerYear);
}
for(const x of ledger.held){
  const fixed=rows.find(r=>r.title.toLowerCase()===x.title.toLowerCase()&&r.artist===x.artist);
  if(v4.held.includes(x.title))assert.ok(!fixed);
  else assert.ok(fixed?.sourceUrl,'V3 hold needs a sourced resolution for '+x.title);
}
const E=catalogueEngine(cat,manifest),reports=await E.modeReports();
assert.equal(reports.bangers.selectable,true);
assert.equal(reports.bangers.songs,rows.length);
assert.equal(reports.bangers.years.length,65);
for(const y of reports.bangers.years)assert.equal((await E.chooseSong(y,'bangers',[])).year,y);
console.log('Bangers 310-song preview selection and original-year invariants passed');
