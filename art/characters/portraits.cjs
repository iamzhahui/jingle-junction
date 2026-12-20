/* Run on the local dev server with Playwright and Chrome available. */
(async()=>{
const {chromium}=await import('playwright'),fs=await import('node:fs');
fs.mkdirSync('outputs/playtest',{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});try{
const p=await b.newPage({viewport:{width:1280,height:810}});p.on('console',m=>{if(m.type()==='error')console.log(m.text())});p.on('pageerror',m=>console.log(m));
await p.goto("http://127.0.0.1:5250/");
let screens=await p.evaluate(async()=>{
const raw=await fetch('/app/market-avatar.ts').then(r=>r.text());
const T=await import(raw.match(/from "(.*?three.js[^"]*)"/)[1]);
const {poseAvatar,buildAvatar}=await import('/app/market-avatar.ts');
const {loadAvatarSkin}=await import('/app/market-avatar-skin.ts');
const ids=['visitor','nora','mia','john','walker','elf','santa','gingerbread','snowman','reindeer'];
const images={};
const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.13;
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);camera.position.set(0,1,5);
const light=(c,k,...xyz)=>{const l=new T.DirectionalLight(c,k);l.position.set(...xyz);scene.add(l)};
scene.add(new T.HemisphereLight(0xfff5ee,0xbaa5a1,1.53));light(0xffead1,2.14,4,5,4);light(0xffc560,2.38,-1,3,-2);light(0xc4daff,.68,-4,.7,2);
let group=new T.Group();scene.add(group);
function frame(x,y,w,h,W,H){
r.setSize(W,H);camera.position.set(x,y,6);camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();r.render(scene,camera)}
const models=await Promise.all(ids.map(id=>loadAvatarSkin(id)));
function save(name){images[name]=r.domElement.toDataURL('image/png').split(',')[1]}
for(let i=0;i<ids.length;i++){
const id=ids[i],{model}=models[i];group.add(model);
model.rotation.y=id==='reindeer'?-.95:-.19;
frame(0,id==='reindeer'?.81:.99,1.70,2.125,360,450);save(id);
if(i<=6){
 model.rotation.y=-.36;frame(0,1.398,1.04,1.18,600,680);save('face-'+id);
}
if(i<=2){model.rotation.y=Math.PI+.24;frame(0,1,1.42,2.12,490,730);save('back-'+id)}
group.remove(model)
}
r.setClearColor(0x24334b,1);
for(let i=0;i<ids.length;i++){const {model}=models[i];model.rotation.y=i===9?-.85:-.16;model.position.set((i%5-2)*1.38,i<5?2.11:0,0);group.add(model)}
frame(0,2.06,6.98,4.32,1700,1052);save('lineup');
group.clear();
const duo=['visitor','nora','mia'].map(id=>buildAvatar(id,''));await new Promise(done=>setTimeout(done,250));duo.forEach((x,i)=>{x.position.x=(i-1)*1.16;x.rotation.y=i===0?Math.PI+.28:-.39;group.add(x);poseAvatar(x,0,.016)});frame(0,1.0,3.57,2.15,1600,964);save('duo');
return images
});
for(let [id,data] of Object.entries(screens))fs.writeFileSync((id.includes('-')||['duo','lineup'].includes(id)?'outputs/playtest/':'public/cinema/cast/')+id+'.png',Buffer.from(data,'base64'));
}finally{await b.close()}})();
