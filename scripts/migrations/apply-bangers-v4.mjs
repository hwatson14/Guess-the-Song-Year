// Offline migration from the 103-song Bangers catalogue. Never query providers during build.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileDatabase,songId} from '../song_database.mjs';
import {catalogueEngine,loadProductionCatalogue} from '../catalogue_runtime.mjs';
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const source='data/song-database.json',db=read(source);
const plan=read('verification/bangers-v4.json');
const {data,manifest}=loadProductionCatalogue();
assert.deepEqual(compileDatabase(db,manifest),data);
const rows=()=>db.memberships.filter(m=>m.mode==='bangers');
if(rows().length===103+plan.additions.length){
  assert.ok(plan.additions.every(a=>rows().some(m=>db.songs[m.songId].title===a.title&&db.songs[m.songId].artist===a.artist&&m.year===a.year)));
  console.log('Bangers v4 already applied');process.exit(0);
}
assert.equal(rows().length,103);
const norm=s=>s.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim().replace(/^the /,'');
const claim=({year,sourceUrl,evidence})=>({year,state:'externally_observed',sourceUrl,evidence});
const release=a=>({answerYear:a.year,year:a.year,state:'externally_observed',claims:[claim(a)]});
function metadata(song){
  const releaseYear=song.release.answerYear;
  const fact=song.release.claims.find(c=>c.year===releaseYear&&c.sourceUrl&&c.state==='externally_observed');
  assert.ok(fact,'Missing accepted source for '+song.title);
  return {releaseYear,source:'singalong-v4',sourceLabel:'Original recording release',
    sourceUrl:fact.sourceUrl,sourceProvider:new URL(fact.sourceUrl).hostname,
    releaseYearEvidence:fact.evidence||'Accepted release evidence on shared master',
    evidenceState:fact.state};
}
for(const c of plan.changes){
  const song=db.songs[c.songId],old=song.release;
  assert.equal(old.answerYear,c.previous);
  assert.equal(song.title,c.title);assert.equal(song.artist,c.artist);
  song.release={...release(c),rejectedClaims:[...(old.rejectedClaims||[]),...old.claims.filter(x=>x.year!==c.year)]};
  if(c.previous===c.year)continue;
  for(const m of db.memberships.filter(m=>m.songId===song.id&&manifest.modes[m.mode].yearBasis==='release')){
    m.year=c.year;
    const prior=m.metadata;
    m.metadata={...metadata(song),sourceRetrievalDate:plan.date};
    if(prior.legacyKeys)m.metadata.legacyKeys=prior.legacyKeys;
  }
}
function add(song,mode){
  assert.ok(!db.memberships.some(m=>m.mode===mode&&m.songId===song.id));
  const metadataRow=metadata(song);
  const providerRefs=Object.fromEntries(['spotify','youtube'].map(p=>{
    const refs=song.providers[p].links.filter(l=>l.state!=='unavailable');
    return [p,refs.length===1?refs[0].id:null];
  }));
  db.memberships.push({songId:song.id,mode,year:song.release.answerYear,metadata:metadataRow,
    fieldOrder:['title','artist','year',...Object.keys(metadataRow),'spotifyId','youtubeId','canonicalKey'],providerRefs});
}
for(const a of plan.additions){
  let song=db.songs[a.songId];
  if(!a.songId){
    const canonicalKey=norm(a.title)+'|'+norm(a.artist),id=songId(canonicalKey);
    assert.ok(!db.songs[id]&&!Object.values(db.songs).some(s=>s.canonicalKey===canonicalKey));
    const providers={spotify:{preferredId:null,links:[]},youtube:{preferredId:null,links:[]}};
    for(const [p,ref] of Object.entries(a.candidates||{})){
      const url=p==='spotify'?'https://open.spotify.com/track/'+ref:'https://www.youtube.com/watch?v='+ref;
      providers[p].links.push({id:ref,url,state:'unverified',origin:'singalong-v4'});
    }
    song=db.songs[id]={id,canonicalKey,title:a.title,artist:a.artist,release:release(a),providers};
  }
  assert.equal(song.title,a.title);assert.equal(song.artist,a.artist);
  assert.equal(song.release.answerYear,a.year);
  add(song,'bangers');
}
// Rick Astley moved to 1987. Reuse The Proclaimers for the 1988 depth floor.
add(db.songs[plan.greatestBackfill],'greatest');
db.catalogue.generatedAt=plan.date;
db.catalogue.sources.bangers='Australian singalongs v4. Shared original recording years. Audio review pending.';
const compiled=compileDatabase(db,manifest);
for(const mode of ['number1_us','number1_au','unexpected','australian'])assert.deepEqual(compiled.modes[mode],data.modes[mode]);
const report=(await catalogueEngine(compiled,manifest).modeReports()).bangers;
assert.equal(report.songs,rows().length);
assert.equal(report.songs,103+plan.additions.length);
assert.ok(report.songs>=300);
fs.writeFileSync(source,JSON.stringify(db,null,2)+'\n');
fs.writeFileSync('data/catalogue.json',JSON.stringify(compiled)+'\n');
console.log({songs:report.songs,coverage:report.coverage,masters:Object.keys(db.songs).length,memberships:db.memberships.length});
