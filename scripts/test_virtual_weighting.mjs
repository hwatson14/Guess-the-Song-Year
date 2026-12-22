import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {catalogueEngine,loadProductionCatalogue} from './catalogue_runtime.mjs';

const {data,manifest}=loadProductionCatalogue();
const E=catalogueEngine(data,manifest),reports=await E.modeReports();
const node={innerHTML:'',textContent:'',classList:{add(){},remove(){}},querySelector(){return null},querySelectorAll(){return[]}};
const saved=new Map();
let fraction=0;
const context=vm.createContext({
  window:{GSYEngine:E,addEventListener(){},scrollTo(){}},console,Math:Object.assign(Object.create(Math),{random:()=>fraction}),
  document:{getElementById:id=>['app','toast'].includes(id)?node:null,addEventListener(){},querySelectorAll:()=>[]},
  localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},
  requestAnimationFrame(){},setTimeout(){},clearTimeout(){},clearInterval(){},navigator:{},URL
});
Object.assign(E,{cardYear:E.baseCardYear,getProvider:()=>'youtube',isSpotifyConnected:()=>false,getSpotifyDevice:()=>'',
  pauseYouTube(){},destroyYouTube(){},resolveSong:async song=>({song,videoId:'test'})});
vm.runInContext(fs.readFileSync('app-policy.js','utf8'),context);
const source=fs.readFileSync('app.js','utf8').replace('  boot();',`
  window.fixture={
    init(mode,reports,minYear=1950,maxYear=2022){
      cfg={...DEFAULT_CFG,playMode:'virtual',mode,minYear,maxYear,victory:'unlimited'};
      modeReports=reports;screen='between';current=null;
      match={active:true,mode,teams:[{name:'A',timeline:[2000],score:0,bonusPoints:5}],turn:0,settings:cfg,
        used:[],history:[],virtualDeck:[],virtualPos:0,songWeighted:true};
      return match;
    },
    takeVirtualCardId,prepareCard,resumeMatch,buyBonusYear,
    restore(saved){match=saved;cfg=saved.settings;current=null;screen='resume'}
  };`);
vm.runInContext(source,context);
const game=context.window.fixture;
const P=context.window.GSYAppPolicy;
const modes=Object.entries(reports).filter(([,r])=>r.selectable);
assert.equal(modes.length,6);
for(const [id,report] of modes){
  const match=game.init(id,reports),n=report.songs;
  if(report.repeatPolicy==='fixed'){
    for(let cycle=0;cycle<2;cycle++){
      const years=new Set();
      for(let i=0;i<n;i++){
        const year=E.baseCardYear(game.takeVirtualCardId());
        assert.equal((await E.chooseSong(year,id,match.used)).year,year);
        years.add(year);
      }
      assert.equal(years.size,73,'Each leader once per cycle');
    }
    continue;
  }
  // Enumerate one midpoint per equal interval in the first-draw distribution.
  // This detects physical-card weighting and any second lottery within the year.
  const openings=new Set();
  for(let i=0;i<n;i++){
    fraction=(i+0.5)/n;
    const year=E.baseCardYear(game.takeVirtualCardId());
    const drawn=await E.chooseSong(year,id,[],match.loadingSongKey);
    assert.equal(drawn.songId,match.loadingSongKey);
    assert.equal(drawn.year,year);openings.add(drawn.songId);
  }
  assert.equal(openings.size,n,id+' must give every song exactly one opening slot');
  const artists=new Set(),distinct=new Set(Object.values(report.songArtists)).size;
  for(let i=0;i<n;i++){
    const card=game.takeVirtualCardId(),key=match.loadingSongKey;
    assert.ok(report.yearSongKeys[E.baseCardYear(card)].includes(key));
    match.used.push(key);artists.add(report.songArtists[key]);
    if(i<distinct)assert.equal(artists.size,i+1,id+' repeated an artist while fresh acts remained');
  }
  assert.equal(new Set(match.used).size,n);
  assert.equal(game.takeVirtualCardId(),null);
}
const alias={yearSongKeys:{2000:['a','b','c']},songArtists:{a:'A',b:'A',c:'B'},songLegacyKeys:{2000:{a:['old-a']}}};
assert.deepEqual([...P.virtualTickets(alias,[2000],['old-a'])].map(t=>t.key),['c']);
assert.deepEqual([...P.virtualTickets(alias,[2000],['old-a','c'])].map(t=>t.key),['b']);

// Real card corrections must not remove years from the virtual pool.
E.cardYear=()=>1970;
fraction=0.75;
const before=game.init('bangers',reports,1994,1994);
const card=game.takeVirtualCardId(),key=before.loadingSongKey;
assert.equal(E.baseCardYear(card),1994);
const resolve=E.resolveSong;
E.resolveSong=()=>new Promise(()=>{});
void game.prepareCard(card);
await new Promise(setImmediate);
const pending=JSON.parse(saved.get('gsy.match.v7'));
assert.equal(pending.loadingSongKey,key);
game.restore(pending);E.resolveSong=resolve;
await game.resumeMatch();
assert.equal(pending.current.song.songId,key);
assert.equal(pending.current.year,1994);
await game.buyBonusYear();
assert.equal(pending.used.length,1);
assert.notEqual(pending.used[0],key);
assert.equal(pending.lastBonusYear.year,1994);
assert.equal(pending.current.song.songId,key);
assert.equal(pending.teams[0].bonusPoints,0);
E.cardYear=E.baseCardYear;
const chart=game.init('number1_au',reports,1999,2001);
await game.prepareCard(game.takeVirtualCardId());
await game.buyBonusYear();
const years=[chart.current.year,chart.lastBonusYear.year,E.baseCardYear(game.takeVirtualCardId())];
assert.equal(new Set(years).size,3,'Bonus cannot duplicate a chart leader in the same cycle');
console.log('Equal opening slots, artist priority, complete depletion, chart cycles, bonuses and pending song recovery passed.');
