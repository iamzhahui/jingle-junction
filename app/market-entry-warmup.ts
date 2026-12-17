type Job={readonly ready:boolean;advance:(budgetMs:number)=>void;cancel:()=>void};
type SceneModule<Avatar,Preparation extends Job>={
 createWebMarketPreparation:()=>Preparation;
 preloadMarketAvatar:(avatar:Avatar)=>Promise<unknown>;
};

/** Load and build the real scenery while the lobby remains interactive. */
export function warmMarketEntrance<Avatar,Preparation extends Job>(
 load:()=>Promise<SceneModule<Avatar,Preparation>>,
 schedule:(fn:()=>void)=>number,
 unschedule:(frame:number)=>void,
){
 let selected:Avatar|undefined,preloaded:Avatar|undefined;
 let module:SceneModule<Avatar,Preparation>|undefined,job:Preparation|undefined;
 let pending:Promise<Preparation>|undefined,frame:number|undefined,cancelled=false,urgent=false;
 let rejectPending:((reason:unknown)=>void)|undefined;
 function preload(){
  if(!module||selected===undefined||selected===preloaded)return;
  preloaded=selected;void module.preloadMarketAvatar(selected).catch(()=>{});
 }
 function start(){
  if(cancelled)return Promise.reject(new Error("Market entrance closed"));
  if(pending)return pending;
  pending=load().then(scene=>{
   if(cancelled)throw new Error("Market entrance closed");
   module=scene;job=scene.createWebMarketPreparation();preload();
   return new Promise<Preparation>((resolve,reject)=>{
    rejectPending=reject;
    function tick(){
     frame=undefined;
     if(cancelled||!job)return;
     try{
      job.advance(urgent?12:7);
      if(job.ready){rejectPending=undefined;resolve(job);}
      else frame=schedule(tick);
     }catch(error){
      rejectPending=undefined;job.cancel();job=undefined;reject(error);
     }
    }
    frame=schedule(tick);
   });
  }).catch(error=>{pending=undefined;throw error;});
  return pending;
 }
 return {
  select(avatar:Avatar){selected=avatar;preload();},
  warm(){void start().catch(()=>{});},
  enter(){urgent=true;return start();},
  cancel(){
   if(cancelled)return;
   cancelled=true;
   if(frame!==undefined)unschedule(frame);
   job?.cancel();rejectPending?.(new Error("Market entrance closed"));rejectPending=undefined;
  },
 };
}
