'use strict';

module.exports = function setup(wx, assetPaths) {
  const g=globalThis, env=Object.create(null);
  g.__JJ_ENV=env;
  const seen=new Set();
  const log=(kind,args)=>{
    const flat=args.map(a=>typeof a==='string'?a:a?.errMsg??a?.message??String(a)).join(' ');
    if(seen.has(kind+flat))return;
    seen.add(kind+flat);console[kind]('[JJ]',flat);
  };
  env.console={log:(...a)=>log('log',a),error:(...a)=>log('error',a),warn:(...a)=>log('warn',a),info:(...a)=>log('info',a),debug:(...a)=>log('debug',a)};
  const sizes=()=>wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
  let info=sizes();
  const canvas=wx.createCanvas(), canvasTypes=new WeakSet([canvas]), imageTypes=new WeakSet();
  env.HTMLCanvasElement=class{static [Symbol.hasInstance](v){return canvasTypes.has(v);}};
  env.HTMLImageElement=class{static [Symbol.hasInstance](v){return imageTypes.has(v);}};
  env.HTMLVideoElement=class{static [Symbol.hasInstance](){return false;}};
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl) throw Error('JJ 需要微信 WebGL2；此设备未提供');
  const one=(o,n)=>{if(typeof o[n]!=='function')o[n]=()=>{};};
  const listeners=new Map(), win=new Map();
  const event=(registry,n,f)=>{if(!registry.has(n))registry.set(n,new Set());registry.get(n).add(f);};
  const remove=(registry,n,f)=>registry.get(n)?.delete(f);
  const dispatch=(registry,n,e)=>registry.get(n)?.forEach(f=>f(e));
  canvas.style={};canvas.addEventListener=(n,f)=>event(listeners,n,f);canvas.removeEventListener=(n,f)=>remove(listeners,n,f);
  canvas.setPointerCapture=()=>{};
  canvas.getBoundingClientRect=()=>({left:0,top:0,width:info.windowWidth,height:info.windowHeight});
  canvas.setAttribute=()=>{};
  const frame=typeof canvas.requestAnimationFrame==='function'?canvas.requestAnimationFrame.bind(canvas):typeof g.requestAnimationFrame==='function'?g.requestAnimationFrame.bind(g):fn=>setTimeout(fn,33);
  const cancel=typeof canvas.cancelAnimationFrame==='function'?canvas.cancelAnimationFrame.bind(canvas):typeof g.cancelAnimationFrame==='function'?g.cancelAnimationFrame.bind(g):clearTimeout;
  const now=typeof g.performance?.now==='function'?g.performance.now.bind(g.performance):Date.now;
  env.performance={now};env.requestAnimationFrame=fn=>frame(()=>fn(now()));env.cancelAnimationFrame=cancel;
  const fs=wx.getFileSystemManager(), pending=new Map();
  const searchNames=Object.keys(assetPaths);
  const urlAssets=new RegExp('^(?:'+searchNames.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')$');
  const resolve=(p)=>typeof p==='string'&&urlAssets.test(p)?assetPaths[p]:null;
  const files=new Set(), blobs=new Map();

  function ensure(path){
    const root=path.split('/')[0];
    if(root==='assets')return Promise.resolve();
    if(!pending.has(root))pending.set(root,new Promise((ok,no)=>wx.loadSubpackage({name:root,success:ok,fail:e=>{console.error("[JJ art package]",root,e.errMsg);no(e);}})).catch(e=>{pending.delete(root);throw e;}));
    return pending.get(root);
  }
  function read(path) {
    return ensure(path).then(()=>new Promise((ok,no)=>fs.readFile({filePath:path,success:r=>ok(r.data),fail:no})));
  }
  let serial=0;
  function createBlobURL(blob){
    const suffix=blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':blob.type==='image/jpeg'?'jpg':'bin';
    const path=wx.env.USER_DATA_PATH+'/jj-art-'+String(Date.now())+'-'+String(++serial)+'.'+suffix;
    const parts=blob.parts;
    const total=parts.reduce((sum,p)=>sum+p.byteLength,0), value=new Uint8Array(total);
    let n=0;for(const part of parts){const v=part instanceof ArrayBuffer?new Uint8Array(part):new Uint8Array(part.buffer,part.byteOffset,part.byteLength);value.set(v,n);n+=v.byteLength;}
    fs.writeFileSync(path,value.buffer);
    blobs.set(path, true);files.add(path);return path;
  }
  function revoke(path){ if(!files.has(path))return; files.delete(path);blobs.delete(path);try{fs.unlinkSync(path);}catch{} }
  // Three GLTFLoader turns original embedded texture bytes into a blob URL.
  // Replace only the storage transport, not the texture format or pixels.
  env.AbortController=class{
    constructor(){const callbacks=new Set();this.signal={aborted:false,addEventListener:(_,f)=>callbacks.add(f),removeEventListener:(_,f)=>callbacks.delete(f)};this.notify=()=>callbacks.forEach(f=>f());}
    abort(){this.signal.aborted=true;this.notify();}
  };
  env.AbortSignal=class{static any(signals){const c=new env.AbortController();for(const s of signals){if(s.aborted)c.abort();else s.addEventListener('abort',()=>c.abort());}return c.signal;}};
  env.ProgressEvent=class{constructor(type,options){Object.assign(this,{type},options);}};
  env.Blob=class{constructor(parts,o={}){this.parts=parts;this.type=o.type;}};
  env.URL=class{static createObjectURL=createBlobURL;static revokeObjectURL=revoke;};
  env.self=env;env.window=env;env.createImageBitmap=undefined;
  env.Headers=class{constructor(x={}){this.x=x;}get(n){return this.x[n]??null;}};
  env.Request=class{constructor(url,options={}){this.url=url;this.options=options;}};
  env.fetch=async request=>{
    const raw=typeof request==='string'?request:request.url, path=resolve(raw);
    if(!path) throw Error('Asset not in JJ manifest: '+raw);
    const bytes=await read(path);
    return {status:200,statusText:'OK',url:raw,arrayBuffer:async()=>bytes,text:async()=>new env.TextDecoder().decode(bytes)};
  };
  env.TextDecoder=typeof g.TextDecoder==='function'?g.TextDecoder:class{decode(bytes){const a=new Uint8Array(bytes.buffer||bytes,bytes.byteOffset||0,bytes.byteLength);let s='';for(let j=0;j<a.length;j++)s+='%'+a[j].toString(16).padStart(2,'0');return decodeURIComponent(s);}};
  function newImage(){
    const image=wx.createImage();imageTypes.add(image);const f=new Map();
    image.addEventListener=(n,fn)=>event(f,n,fn);
    image.removeEventListener=(n,fn)=>remove(f,n,fn);
    image.onload=()=>dispatch(f,'load',{target:image});
    image.onerror=e=>dispatch(f,'error',e);
    // GLTFLoader detects the Image object itself; wrap the src setter without replacing image.
    let ptr=image, original;
    while(ptr&&!original){original=Object.getOwnPropertyDescriptor(ptr,'src');ptr=Object.getPrototypeOf(ptr);}
    if(!original?.set){
      // Some WeChat devices expose a value data property. Use the real object in event.target,
      // and let document image element setter delegate to that real object.
      const target={ addEventListener:image.addEventListener,removeEventListener:image.removeEventListener };
      Object.defineProperty(target,'src',{set:p=>{const local=resolve(p)||p;ensureIfNeeded(p,local,()=>{image.src=local;},e=>image.onerror(e));},get:()=>image.src});
      Object.defineProperty(target,'width',{get:()=>image.width});
      Object.defineProperty(target,'height',{get:()=>image.height});
      return target;
    }
    Object.defineProperty(image,'src',{configurable:true,set:p=>{
      const local=resolve(p)||p;ensureIfNeeded(p,local,()=>original.set.call(image,local),e=>image.onerror(e));
    },get:()=>original.get?.call(image)});
    return image;
  }
  function ensureIfNeeded(raw,local,ok,no){if(resolve(raw))ensure(local).then(ok,no);else if(blobs.has(raw))ok();else no(Error('Image not in JJ manifest: '+raw));}
  let used=false;
  const element=(n,main=false)=>{
    if(n==='canvas'){
      if(main&&!used){used=true;return canvas;}
      const c=wx.createCanvas();canvasTypes.add(c);c.style={};one(c,'setAttribute');return c;
    }
    if(n==='img') return newImage();
    if(n==='video')return {pause(){},load(){},removeAttribute(){},readyState:0,setAttribute(){},addEventListener(){}};
    throw Error('Unsupported renderer node: '+n);
  };
  env.setInterval=setInterval;env.clearInterval=clearInterval;
  env.document={hidden:false,body:{classList:{contains:()=>false}},querySelector:()=>null,
    createElement:n=>element(n),createElementNS:(_,n)=>element(n,true),addEventListener(){},removeEventListener(){}};
  env.matchMedia=()=>({matches:true});env.devicePixelRatio=info.pixelRatio;
  env.innerWidth=info.windowWidth;env.innerHeight=info.windowHeight;
  env.addEventListener=(n,f)=>event(win,n,f);env.removeEventListener=(n,f)=>remove(win,n,f);
  const mount={get clientWidth(){return info.windowWidth;},get clientHeight(){return info.windowHeight;},appendChild(){},removeChild(){}};
  wx.onWindowResize?.(()=>{info=sizes();env.innerWidth=info.windowWidth;env.innerHeight=info.windowHeight;dispatch(win,'resize',{});});
  wx.onHide?.(()=>{env.document.hidden=true;});
  wx.onShow?.(()=>{env.document.hidden=false;});
  let id=null;
  const touch=(phase,event)=>{
    for(const t of event.changedTouches||[]){
      const i=t.identifier??0;
      if(phase==='pointerdown'&&id===null)id=i;
      if(i!==id)continue;
      dispatch(listeners,phase,{type:phase,pointerId:i,pointerType:'touch',clientX:t.clientX??t.x,clientY:t.clientY??t.y,preventDefault(){}});
      if(phase==='pointerup'||phase==='pointercancel')id=null;
    }
  };
  return {canvas,gl,mount,sizes,touch,dispatch:(n,e)=>dispatch(win,n,e),read,element};
};
