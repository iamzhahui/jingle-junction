/** Warm-up work can be advanced in frame-sized slices or completed synchronously by the web entry. */
export function incrementalBuild<T>(work:Generator<string,T,unknown>,release:()=>void,now=()=>performance.now()){
 let result:T|undefined,stage="",closed=false,transferred=false,cpuMs=0,largestStepMs=0;
 function step(){
  const start=now(),next=work.next(),elapsed=now()-start;
  cpuMs+=elapsed;largestStepMs=Math.max(largestStepMs,elapsed);
  if(next.done)result=next.value;
  else stage=next.value;
 }
 const take=()=>{
  if(closed||transferred||result===undefined)throw Error("Market is not prepared");
  const prepared=result;result=undefined;transferred=true;return prepared;
 };
 return {
  get ready(){return result!==undefined&&!closed&&!transferred;},
  get timings(){return {cpuMs,largestStepMs,stage};},
  advance(budgetMs:number){
   if(closed||transferred||result!==undefined)return;
   const deadline=now()+Math.max(0,budgetMs);
   do{step();}while(result===undefined&&now()<deadline);
  },
  finish(){if(closed||transferred)throw Error("Market preparation is closed");while(result===undefined)step();return take();},
  take,
  cancel(){if(closed||transferred)return;closed=true;result=undefined;try{work.return(undefined as T);}finally{release();}},
 };
}
