'use strict';
const fs=require('node:fs'),path=require('node:path'), esbuild=require('esbuild');
const here=__dirname, repo=path.resolve(here,'../../..'), out=process.argv[2]&&path.resolve(process.argv[2]);
if(!out||out===repo||out.startsWith(repo+path.sep))throw Error('Usage: node ports/wechat/portrait/build.cjs [separate output directory]');
fs.mkdirSync(out,{recursive:true});
const prefix=path.join(repo,'public');
const assets=['cinema/chalet.glb','cinema/sky-alps.webp','cinema/sky-forest.webp','cinema/winter.jpg',...fs.readdirSync(path.join(prefix,'market-materials')).filter(x=>x.endsWith('.webp')).map(x=>'market-materials/'+x),...fs.readdirSync(path.join(prefix,'cinema/cast')).filter(x=>x.endsWith('.glb')||(x.endsWith('.png')&&x!=='walker.png')).map(x=>'cinema/cast/'+x)];
const pack=[], manifest={};
for(const name of assets.sort((a,b)=>fs.statSync(path.join(prefix,b)).size-fs.statSync(path.join(prefix,a)).size)){
 const source=path.join(prefix,name), bytes=fs.statSync(source).size;
 let group=pack.find(c=>c.size+bytes<=3.8*1024*1024);
 if(!group){const root='art'+(pack.length+1);group={root,size:0};pack.push(group);fs.mkdirSync(path.join(out,root),{recursive:true});fs.writeFileSync(path.join(out,root,'game.js'),'// Asset-only subpackage.\n');}
 group.size+=bytes;
 const target=group.root+'/'+name;manifest['/'+name]=target;
 fs.mkdirSync(path.dirname(path.join(out,target)),{recursive:true});fs.copyFileSync(source,path.join(out,target));
}
function dump(name,data){fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n');}
dump('game.json',{deviceOrientation:'portrait',showStatusBar:false,iOSHighPerformance:true,subpackages:pack.map(({root})=>({name:root,root}))});
const generic={appid:'touristappid',compileType:'game',projectname:'JJ-native-portrait',setting:{es6:true,minified:false}};
if(!fs.existsSync(path.join(out,'project.config.json')))dump('project.config.json',generic);
const platform=esbuild.transformSync(fs.readFileSync(path.join(here,'platform.js'),'utf8'),{loader:'js',target:'es2017'});
fs.writeFileSync(path.join(out,'platform.js'),platform.code);
for(const f of ['startup.js','canvas-paths.js'])fs.copyFileSync(path.join(here,f),path.join(out,f));
require('./render-music.cjs')(path.join(out,'winter-night.wav'));
fs.writeFileSync(path.join(out,'game.js'),"'use strict';require('./startup.js')(wx,()=>require('./platform.js'),()=>require('./manifest.js'),()=>require('./scene.js'));\n");
fs.writeFileSync(path.join(out,'manifest.js'),'module.exports='+JSON.stringify(manifest)+';\n');
esbuild.build({absWorkingDir:repo,
plugins:[{name:'wx-canvas-paths',setup(build){
 build.onLoad({filter:/\.tsx?$/},args=>{
  if(!args.path.startsWith(path.join(repo,'app')+path.sep)&&!args.path.startsWith(here+path.sep))return;
  const source=fs.readFileSync(args.path,'utf8');
  if(!/\.(roundRect|ellipse)\(/.test(source))return;
  const contents=source.replace(/\b([A-Za-z_$][\w$]*)\.(roundRect|ellipse)\(/g,(_,ctx,m)=>'globalThis.__JJ_ENV.'+m+'Path('+ctx+',');
  if(/\.(roundRect|ellipse)\(/.test(contents))throw Error('Unsupported canvas call '+args.path);
  return {contents,loader:args.path.endsWith('.tsx')?'tsx':'ts'};
 });
}}],entryPoints:[path.join(here,'scene-entry.ts')],bundle:true,format:'cjs',target:'es2017',minify:true,sourcemap:false,jsx:'automatic',outfile:path.join(out,'scene.js'),define:{'process.env.NODE_ENV':'"production"',...Object.fromEntries(['window','document','self','createImageBitmap','Headers','Request','Blob','URL','fetch','TextDecoder','performance','requestAnimationFrame','cancelAnimationFrame','HTMLCanvasElement','HTMLImageElement','HTMLVideoElement','console','AbortController','AbortSignal','ProgressEvent'].map(n=>[n,'globalThis.__JJ_ENV.'+n]))}}).then(()=>console.log(JSON.stringify({out,assets:assets.length,packages:pack,bundle:fs.statSync(path.join(out,'scene.js')).size},null,2))).catch(e=>{console.error(e);process.exitCode=1;});
