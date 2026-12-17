import type {InteriorId} from "./interior-world";
import type {Meal} from "./seating";
const cocoa:Meal={name:"热可可",cost:7,vendor:0};
const cookie:Meal={name:"姜饼",cost:5,vendor:2};
const soup:Meal={name:"奶油蘑菇浓汤",cost:6};
const restaurant=[{name:"葱油鸡饭",cost:9},{name:"蘑菇青菜饺",cost:7},{name:"圣诞烤鸡",cost:11},soup];
export function diningMenu(id:InteriorId,prices:number[]):Meal[]{
 if(id==="restaurant")return restaurant;
 if(id==="lodge")return [{name:"雪山热汤",cost:0},cocoa,cookie];
 if(id==="cinema")return [{name:"烤栗子",cost:5,vendor:11},cocoa,cookie];
 if(id==="bakery")return [{name:"莓果酥饼",cost:5},cookie,cocoa];
 if(id==="cocoa")return [cocoa,cookie,{name:"蜂蜜松饼",cost:prices[12],vendor:12}];
 const specials:Record<string,string>={vintage:"雪夜音乐盒",workshop:"红丝带手作礼盒",toyshop:"红色木火车"};
 return specials[id]?[{name:specials[id],cost:id==="workshop"?4:id==="vintage"?12:8,gift:"🎁"},cocoa,cookie]:[cocoa,cookie];
}
