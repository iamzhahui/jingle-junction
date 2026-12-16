export const EXTRA_STALLS = [
  { title:"蜂蜜松饼", description:"热松饼外脆里软，浇上一点蜂蜜和肉桂。", en:"Honey Waffles", enDescription:"Hot waffles with a crisp edge, cinnamon, and a drizzle of honey.", icon:"🧇", price:6 },
  { title:"冬夜小灯", description:"把一盏暖色星灯带回家，送给等你的人。", en:"Winter Lanterns", enDescription:"Take a warm star lantern home for someone waiting up.", icon:"🏮", price:9 },
  { title:"果酱饼干", description:"酥饼中间是露出一点红色的酸甜莓果酱。", en:"Jam Cookies", enDescription:"Buttery cookies with a bright raspberry center.", icon:"🍪", price:5 },
  { title:"彩绘小屋", description:"用木屑和一小盏灯做成的迷你圣诞小屋。", en:"Painted Cottages", enDescription:"Tiny painted wooden cottages, each with its own warm light.", icon:"🏠", price:11 },
  { title:"冬青花环", description:"冬青、松果和红丝带扎成了一个可以带回家的花环。", en:"Holly Wreaths", enDescription:"Holly, pinecones, and red ribbon tied into winter wreaths.", icon:"🎀", price:8 },
  { title:"雪橇铃铛", description:"摇一摇，就能听见清亮的圣诞铃声。", en:"Sleigh Bells", enDescription:"Shake these brass sleigh bells for a bright Christmas chime.", icon:"🔔", price:8 },
  {title:"德式烤香肠",description:"炭火烤到外皮微脆，夹进面包，淋上芥末酱。",en:"Bratwurst",enDescription:"A grilled sausage in a soft roll with mustard.",icon:"🌭",price:8},
  {title:"烤棉花糖",description:"火盆上慢慢转，等外层烤成浅褐色，里面刚好融化。",en:"Toasted Marshmallows",enDescription:"A warm skewer with golden edges and a soft centre.",icon:"🍡",price:4},
  {title:"芝士焗土豆",description:"烤裂的土豆里浇了一勺融化的芝士，撒上香葱。",en:"Raclette Potatoes",enDescription:"Roasted potatoes under a blanket of molten cheese.",icon:"🥔",price:8},
  {title:"热苹果汁",description:"苹果和橙片慢煮，放入一根肉桂棒，趁热喝。",en:"Hot Apple Juice",enDescription:"Warm spiced apple juice with a slice of orange.",icon:"🍊",price:6},
  {title:"圣诞树蛋糕",description:"裱上一圈圈开心果奶油，顶端点缀金色糖星。",en:"Christmas Tree Cakes",enDescription:"Pistachio cream and a golden sugar star.",icon:"🧁",price:9},
] as const;

export const STALL_PRICES=[7,12,5,9,8,6,15,5,11,8,10,5,...EXTRA_STALLS.map(stall=>stall.price)];
export const STREET_FOOD:Record<number,string>={0:"热可可",2:"姜饼",5:"椒盐卷饼",7:"糖苹果",11:"烤栗子",12:"蜂蜜松饼",14:"果酱饼干",18:"德式烤香肠",19:"烤棉花糖",20:"芝士焗土豆",21:"热苹果汁",22:"圣诞树蛋糕"};
export const FOOD_TRAIL=[19,18,12,5,20,0,7,22,2,14,21,11];
export type SnackOrder={index:number;name:string;id:string};
