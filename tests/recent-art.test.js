const assert=require("assert"), vm=require("vm"), fs=require("fs");
const code=fs.readFileSync(require.resolve("../app.js"),"utf8");
function section(start,end){
  return code.slice(code.indexOf("function "+start+"("),code.indexOf("function "+end+"("));
}
const source={id:"src",type:"xtream"},cache={},records={},a={recordsByUid:records,positions:{},ratingLive:{}};
let calls=0;
const rows=[{series_id:4,name:"Show",cover:"main"},{series_id:5,name:"Other",cover:"other"}];
const ctx={a,U:()=>source,we:()=>cache,Qe:()=>"",je:()=>{calls++;return Promise.resolve(rows)},
  St:r=>r.sourceId===source.id,Ui:()=>false,X:()=>0,P:String,H:String,V:String,Q:String,
  Xe:()=>"",Ti:()=>"",Ai:()=>"",We:()=>"",de:x=>x};
vm.runInNewContext(section("libraryPoster","Et")+section("seasonRecords","playSaved")+section("et","tt"),ctx);
const parent=ctx.et("series",rows[0]),row=id=>({id,episode_num:id,movie_image:"thumbnail"});
const episodes=ctx.seasonRecords(parent,1,[row(1),row(2)]).concat(ctx.seasonRecords(parent,2,[row(3)]));
assert.equal(new Set(episodes.map(r=>r.uid)).size,3);
for(const r of episodes){
  assert.equal(r.seriesPoster,"main");
  const html=ctx.wt(r,false,true);
  assert(html.includes("icon.png") && html.includes("data-series-art") && !html.includes("thumbnail"));
}
const movie={uid:"movie",view:"movies",poster:"movie.jpg"};
assert.equal(ctx.wt(movie),ctx.wt(movie,false,true));
assert(ctx.wt(movie).includes("movie.jpg"));
delete records[parent.uid];
const old=[{seriesId:"4"},{seriesTitle:"Other"},{seriesId:9,seriesTitle:"Show"},{seriesTitle:"Missing"}];
const imgs=old.map((r,i)=>{
  records[i]=Object.freeze({...r,sourceId:"src"});
  return {getAttribute:()=>i};
});
const root={querySelectorAll:()=>imgs,contains:img=>img!==imgs[3]};
ctx.historyArtwork(root);
ctx.historyArtwork(root);
setImmediate(()=>{
  assert.equal(calls,1);
  assert.deepEqual(imgs.map(i=>i.src),["main","other",undefined,undefined]);
  assert.equal(ctx.seriesArtwork([...rows,{series_id:6,name:"Show"}])({seriesTitle:"Show"}),"");
  console.log("Recently Watched series artwork passed");
});

vm.runInNewContext(section("watchingShelf","At"),ctx);
ctx.z=String;
assert(code.includes('watchingShelf("Continue watching",r)'));
const resumed=episodes.map(r=>Object.freeze({...r,_resume:Object.freeze({currentTime:300,duration:2400})}));
const before=JSON.stringify(resumed);
const shelf=ctx.watchingShelf("Continue watching",[...resumed,movie]);
assert.equal((shelf.match(/data-series-art=/g)||[]).length,3);
assert.equal((shelf.match(/poster-badge--resume/g)||[]).length,3);
assert(shelf.includes(ctx.wt(movie)) && !shelf.includes("thumbnail"));
assert.equal(JSON.stringify(resumed),before);
resumed.forEach(r=>assert.strictEqual(records[r.uid],r));
console.log("Continue Watching artwork and resume records passed");
