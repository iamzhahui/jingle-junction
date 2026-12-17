'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const out=path.resolve(process.argv[2]||'');const repo=path.join(__dirname,'../../..');
const json=n=>JSON.parse(fs.readFileSync(path.join(out,n),'utf8'));
const manifest=require(path.join(out,'manifest.js'));
const pub=path.join(repo,'public');
const bytes=p=>fs.statSync(path.join(out,p)).size, digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const game=json('game.json');
assert.equal(game.deviceOrientation,'portrait');
assert.equal(game.iOSHighPerformance,true);
assert.equal(json('project.config.json').compileType,'game');
assert.equal(game.subpackages.length,5);
assert.equal(Object.keys(manifest).length,27);
assert.ok(manifest['/cinema/chalet.glb']&&manifest['/cinema/cast/visitor.glb']);
const data=new Set(Object.values(manifest));
assert.equal(data.size,27);
for(const [url,p] of Object.entries(manifest)){
 assert.ok(/\.(?:glb|webp|jpg|png)$/.test(url));
 const root=p.split('/')[0];
 assert.ok(game.subpackages.some(s=>s.root===root));
 assert.equal(digest(path.join(out,p)),digest(path.join(pub,url.slice(1))),url);
}
const root=['manifest.js','scene.js','game.js','platform.js','game.json','project.config.json','startup.js','canvas-paths.js','winter-night.wav'];let total=root.reduce((n,p)=>n+bytes(p),0);
assert.ok(total<4*1024*1024);
const wave=fs.readFileSync(path.join(out,'winter-night.wav'));
assert.equal(wave.toString('ascii',0,4),'RIFF');
assert.equal(wave.readUInt32LE(24),16000);
assert.equal((wave.length-44)/2/16000,44.64);
assert.ok(wave.subarray(44,44+16000).some(Boolean));
for(const s of game.subpackages){
 const size=bytes(s.root+'/game.js')+[...data].filter(p=>p.startsWith(s.root+'/')).reduce((n,p)=>n+bytes(p),0);
 assert.ok(size<4*1024*1024,s.root);total+=size;
}
assert.ok(total<30*1024*1024);
console.log(`Portrait; ${data.size} exact original SHA-256 assets; ${game.subpackages.length} subpackages; ${total} bytes`);
