const fs=require("fs"), vm=require("vm"), assert=require("assert");
const code=fs.readFileSync(require.resolve("../app.js"),"utf8");
const section=(from,to)=>code.slice(code.indexOf("function "+from+"("),code.indexOf("function "+to+"("));
const source={id:"src",type:"xtream"}, overlay={}, requests=[];
let info, prompt, message, starts=0;
const context={
  a:{overlay,recordsByUid:{}},s:{overlayPrev:{style:{}},overlayNext:{style:{}}},
  U:()=>source,we:()=>({seriesInfo:{}}),Qe:(_,action)=>action,
  je(action){
    requests.push(action);
    return Promise.resolve(action==="get_series"?[{name:"Series",series_id:8}]:info);
  },
  An(record,list,index,resume){
    starts++;
    Object.assign(overlay,{open:true,record,list,index,resume,subtitle:{}});
    context.s.overlayPrev.style.display=context.s.overlayNext.style.display=list?"inline-block":"none";
  },
  N:p=>prompt=p,ue:m=>message=m,Ti:(_,title)=>title,Ai:()=>"",We:(_,kind,id)=>kind+"/"+id,de:x=>({...x})
};
vm.runInNewContext(section("seasonRecords","Di")+section("libraryPoster","seriesArtwork")+section("et","tt")+section("xn","An"),context);
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const row=id=>({id,title:"E"+id,episode_num:id});
const saved=id=>({sourceId:"src",view:"episode",uid:"src:episode:"+id,episodeId:id,seasonNumber:1,seriesTitle:"Series",_resume:{currentTime:300}});
async function run(){
  info={episodes:{1:[1,2,3].map(row),2:[row(4)]}};
  const original=saved(2);
  context.playSaved(original);
  assert.strictEqual(overlay.record,original);
  assert.strictEqual(overlay.resume,undefined);
  await tick();
  assert.equal(original.seriesId,8);
  for(const button of Object.values(context.s)) assert.equal(button.style.display,"inline-block");
  for(const direction of [-1,1]){
    context.xn(direction);
    assert.equal(prompt.cancelLabel,"Stay here");
    assert.equal(prompt.returnFocusSelector,"#overlay-playpause");
    assert.equal(starts,1);
  }
  for(const [direction,id] of [[1,3],[-1,2],[-1,1]]){
    context.xn(direction);
    assert.equal(prompt.message,"E"+id);
    prompt.onConfirm();
    assert.equal(overlay.record.episodeId,id);
    assert.equal(overlay.record.seriesId,8);
    if(id===3){context.xn(1);assert.match(message,/last episode/)}
  }
  context.xn(-1);assert.match(message,/first episode/);
  info={episodes:{1:[row(1),row(3)]}};
  context.playSaved({...saved(1),seriesId:8});await tick();
  context.xn(1);prompt.onConfirm();assert.equal(overlay.record.episodeId,3);
  context.playSaved(original);await tick();assert.equal(overlay.list,null);
  info=new Promise(resolve=>setImmediate(()=>resolve({episodes:{1:[row(2)]}})));
  context.playSaved(original);await Promise.resolve();
  context.playSaved({view:"movies"});await tick();await tick();
  assert.equal(overlay.list,null);
  context.je=()=>Promise.reject(Error("offline"));
  context.playSaved(original);await tick();
  assert.strictEqual(overlay.record,original);assert.equal(overlay.list,null);
  assert.equal(context.s.overlayNext.style.display,"none");
  console.log("Continue Watching passed");
}
run().catch(error=>{console.error(error);process.exitCode=1});
