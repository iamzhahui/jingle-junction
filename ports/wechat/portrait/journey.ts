import {chapters,citizens,fresh,meals,stars,type Journey} from "../../../app/town";
import {STALL_PRICES} from "../../../lib/market-stalls";
export function nativeJourney(saved:any,save:(v:unknown)=>void,toast:(v:string)=>void){
 const journey={current:{...fresh,...saved?.life} as Journey},l=journey.current;
 let wallet=Number.isFinite(saved?.wallet)?saved.wallet:50, bag:number[]=Array.isArray(saved?.bag)?saved.bag.slice():[], talkAt=-Infinity;
 const gifts:string[]=Array.isArray(saved?.gifts)?saved.gifts.slice():[];
 const sync=()=>save({life:l,wallet,bag,gifts});
 const advance=(step:number)=>{if(l.step!==step||!chapters[step])return false;const t=chapters[step];l.step++;l.xp+=25;l.bonds=l.bonds.map((b,i)=>b+Number(i===t.person));wallet+=t.pay;sync();toast(t.title+" · 完成");return true;};
 return {journey,get wallet(){return wallet},get bag(){return [...bag]},get gifts(){return [...gifts]}, gift(name:string){gifts.push(name);sync();toast(name+"已放入背包");},
 rewardTalk(){if(Date.now()-talkAt>=60000){talkAt=Date.now();wallet+=2;sync();toast("收到祝福 · +2 金币");}},
 talk(id:number){if(chapters[l.step]?.person!==id){l.bonds=l.bonds.map((v,i)=>i===id?Math.max(v,1):v);this.rewardTalk();sync();return}
 if(l.step===4){const i=bag.indexOf(2);if(i<0)return toast("先到姜饼摊买一份姜饼");bag.splice(i,1);}
 if(l.step===6){if(wallet<12)return toast("需要 12 金币");wallet-=12;}advance(l.step);},
 boardCarousel(){if(l.step===5)return true;if(wallet<3){toast("乘车需要 3 金币");return false;}wallet-=3;sync();return true;},
 finish(k:string){l.xp+=10;l.rides+=Number(k!=="dance");const wanted:Record<string,number>={carousel:5,dance:7,ski:8,wheel:9};if(wanted[k]!==l.step||!advance(l.step)){sync();toast("体验完成 · +10 XP");}},
 collect(i:number){if(l.found.includes(i))return;l.found=[...l.found,i];l.xp+=8;wallet+=4;if(l.found.length===stars.length)l.owned=[...l.owned,4];sync();},
 charge(n:number){if(!Number.isFinite(n)||n<0||wallet<n){toast("金币不够");return false;}wallet-=n;sync();return true;},
 food(i:number,pack:boolean){if(!meals[i]||!this.charge(STALL_PRICES[i]))return false;if(pack){bag.push(i);if(i===2)advance(3);sync();toast(meals[i]+"已放入背包");}return true;},
 unpack(i:number){const v=bag.splice(i,1)[0];sync();return v;},
 snack(i:number){if(meals[i]&&!l.tasted.includes(i)){l.tasted=[...l.tasted,i];if(l.tasted.length%3===0)wallet+=12;}l.xp+=5;l.snacks++;l.warmUntil=Date.now()+90000;if(i!==0||!advance(1))sync();}
 };
}
