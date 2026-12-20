import {COASTER_BOARD} from "./market-landmarks";
import {STREET_FOOD} from "../lib/market-stalls";
export const citizens = [
  {name:"米娅",job:"雪松邮局 · 信使",look:"mia",x:-2.15,z:28.6, greeting:"镇里的人都说，雪落在鼻尖的那一刻许愿最灵。我的愿望？让每盏灯都亮到春天。"},
  {name:"诺拉",job:"面包师",look:"nora",x:2.55,z:17.8, greeting:"我把最后一炉姜饼做成了小马。等木马开起来，你能认出哪一匹是我的模特吗？"},
  {name:"老约翰",job:"游乐园 · 钟表匠",look:"john",x:7.35,z:-5.2,greeting:"听，八匹木马，八个音。等风吹过来，铜铃就会替我伴奏。"},
] as const;
export const roundabout = {x:11.5,z:-9.6};
export const stops = {
  fair:["圣诞美食街",0,34.1,0],coaster:["冰峰飞车 · 过山车",COASTER_BOARD.x,COASTER_BOARD.z,COASTER_BOARD.yaw],
  entry:["南门邮局",-.72,30.3,.55], cocoa:["热可可小屋",-2.6,23.2,1.08], bakery:["姜饼摊",-3.58,16.17,1.42],
  nora:["面包师诺拉",1.2,19,-.83], john:["钟表匠约翰",6.15,-3.9,-.84],
  bench:["广场长椅",5.43,4.65,-2.27942],
  carousel:["星光旋转木马",11.5,-3.7,0], tree:["圣诞树舞池",-3.54,3.88,-.74],
  slide:["雪人滑梯",-24.11,-4.72,1.93], ski:["雪松滑雪坡",39,-14,3.14], wheel:["极光摩天轮",0,-33,0],
  cafe:["松木餐厅",-11.6,33.9,.7], cinema:["星光影院",11.6,33.9,-.72],
} as const;
export type Stop=keyof typeof stops;
export const outfits=[
  {name:"原装",color:"#e9ddbf",price:0,level:1},
  {name:"蔓越莓披风",color:"#b72438",price:9,level:1},
  {name:"针叶林披风",color:"#0e795d",price:15,level:2},
  {name:"极夜星光披风",color:"#384ba5",price:25,level:3},
  {name:"雪松金羽披风",color:"#d49521",price:0,level:1},
];
export const chapters: {title:string;hint:string;where:Stop;person?:number;story?:string;action?:string;pay:number}[]=[
 {title:"初到雪灯集市",hint:"找南门的米娅报到",where:"entry",person:0,story:"终于等到你了！今晚是冬至灯会，游乐园的灯却全熄了。你愿意帮忙吗？先去前面左手的咖啡屋，喝杯热可可暖暖身子。",action:"接下灯会委托",pay:8},
 {title:"掌心的热可可",hint:"去热可可小屋门前按 F 买一杯",where:"cocoa",pay:12},
 {title:"一封甜味的信",hint:"找到面包师诺拉",where:"nora",person:1,story:"米娅让你来的？约翰修木马忘了晚餐。请从广场左侧的姜饼摊带一块姜饼给他，别在路上偷吃了。",action:"接下送餐任务",pay:6},
 {title:"雪夜送餐",hint:"去姜饼摊，按 2 打包带走",where:"bakery",pay:0},
 {title:"雪夜送餐",hint:"将姜饼交给钟表匠约翰",where:"john",person:2,story:"还是热的！给你留了张试乘券。齿轮昨天刚上过油，帮我试试旋转木马，听听它的八音盒吧。",action:"递上姜饼",pay:18},
 {title:"八音盒试车",hint:"在游乐园坐一圈旋转木马",where:"carousel",pay:15},
 {title:"点灯工程",hint:"找约翰一起点亮游乐园",where:"john",person:2,story:"就差最后一串灯！用 12 枚金币添置灯泡，我来接线。听见钟声就抬头看，整个广场都会亮起来。",action:"安装灯带 · 12 金币",pay:0},
 {title:"第一场雪舞",hint:"在圣诞树下跳一支舞",where:"tree",pay:20},
 {title:"山顶来信",hint:"从雪松山顶滑到山脚",where:"ski",pay:24},
 {title:"天际的礼物",hint:"登上摩天轮，欣赏一圈烟花",where:"wheel",pay:35},
 {title:"灯火守护人",hint:"回南门找米娅领取纪念章",where:"entry",person:0,story:"你听，钟声又响起来了。谢谢你陪我们修好游乐园！这枚雪松纪念章属于你。下次来，门口那盏灯永远为你亮着。",action:"收下雪松纪念章",pay:50},
];
export const meals=STREET_FOOD;
export type Journey={tasted:number[];found:number[];step:number;xp:number;warmUntil:number;cape:number;owned:number[];bonds:number[];rides:number;snacks:number};
export const fresh:Journey={tasted:[],found:[],step:0,xp:0,warmUntil:0,cape:0,owned:[0],bonds:[0,0,0],rides:0,snacks:0};
export type Travel={stop:Stop}|{door:import("./interior-world").InteriorId};

export const traits={
  santa:"送礼使者 · 每完成一项委托额外获得 2 金币",
  elf:"手艺人 · 裁缝铺购买披风少花 3 金币",
  reindeer:"雪地飞奔 · 徒步速度提高 25%",
  snowman:"雪道高手 · 滑雪和滑梯奖励翻倍",
  gingerbread:"甜点师 · 进食的暖身时间延长到 3 分钟",
  visitor:"旅行家 · 每次游玩和跳舞额外获得 5 XP",
};

// The clues are intentionally walkable from the fast-travel stops.
export const stars=[
 {x:.18,z:25.9,hint:"南门内，第一串彩灯下"},
 {x:-6.4,z:5,hint:"圣诞树西侧的长椅对面"},
 {x:16.6,z:-8,hint:"旋转木马东侧的雪地"},
 {x:3.3,z:-34.4,hint:"摩天轮到留言板的小路"},
 {x:0,z:43.25,hint:"南门外的喷泉旁"},
];

const passers=["santa","elf","reindeer","walker","gingerbread","snowman"] as const;
export function crowd(player:string,i:number){
 const choices=passers.filter(id=>id!==player);
 return choices[i%choices.length];
}
