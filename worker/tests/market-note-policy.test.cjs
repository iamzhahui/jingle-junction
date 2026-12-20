const assert=require('node:assert/strict'),test=require('node:test'),esbuild=require('esbuild');
const {DatabaseSync}=require('node:sqlite');
const js=esbuild.buildSync({stdin:{contents:"export { handleMarketNotes } from './market-cabins'; export { rejectsMarketNoteField } from './market-note-policy';",resolveDir:__dirname+'/..',loader:'ts'},bundle:true,write:false,format:'cjs'}).outputFiles[0].text;
const mod={exports:{}};
new Function('module','exports',js)(mod,mod.exports);
const {handleMarketNotes,rejectsMarketNoteField}=mod.exports;
function realSqlite(){
 const statements=[];
 const local=new DatabaseSync(':memory:');
 class Statement {
  constructor(sql, args=[]){this.sql=sql;this.args=args}
  bind(...args){return new Statement(this.sql,args)}
  _all(){return local.prepare(this.sql).all(...this.args)}
  async all(){return {results:this._all()}}
  async first(){return this._all()[0]??null}
  async run(){
   statements.push([this.sql,this.args]);
   if(/^\s*SELECT/i.test(this.sql))return {results:this._all(),meta:{changes:0}};
   const {changes}=local.prepare(this.sql).run(...this.args);
   return {results:[],meta:{changes}}
  }
 }
 let tail=Promise.resolve();
 return {statements,prepare(sql){return new Statement(sql)},batch(entries){
  const job=tail.then(async()=>{local.exec('BEGIN');try{const out=[];for(const e of entries)out.push(await e.run());local.exec('COMMIT');return out;}catch(e){local.exec('ROLLBACK');throw e;}});
  tail=job.catch(()=>{});return job;
 }};
}

test('normalises compatibility characters, spacing and case without substring false positives',()=>{
 for(const bad of ['ＳＨＩＴ！','f.u.c.k','f\u200buck','傻　逼','傻\uFE0F－逼','操你媽','八九 民運','雪地里SHIT了']) assert.equal(rejectsMarketNoteField(bad),true,bad);
 for(const ok of ['圣诞快乐！','Merry Christmas 🎄','hello classmate','Scunthorpe','assorted cocoa','台湾来的朋友圣诞快乐','中国圣诞集市']) assert.equal(rejectsMarketNoteField(ok),false,ok);
});
test('operator-provided terms extend the baseline without affecting ordinary text',()=>{
 const terms = '违禁示例\nTEST TERM\n.\n[';
 assert.equal(rejectsMarketNoteField('违禁 - 示例',terms),true);
 assert.equal(rejectsMarketNoteField('TEST-term here',terms),true);
 assert.equal(rejectsMarketNoteField('respecting the contest terms',terms),false);
 assert.equal(rejectsMarketNoteField('违禁示例'),false);
 assert.equal(rejectsMarketNoteField('傻逼',terms),true);
});
test('web direct API blocks body and nickname and never stores rejected notes',async()=>{
 const db=realSqlite();
 const handle=(body)=>handleMarketNotes(new Request('https://market.example/api/market-notes',body?{method:'POST',headers:{Origin:'https://market.example','Content-Type':'application/json'},body:JSON.stringify(body)}:undefined),db);
 for(const [name,text] of [['Happy','台獨 建國'],['ＦＵＣＫ','Merry Christmas'],['Happy','mother-fucker!']]){
  const response=await handle({guest:'webguest1',name,text});
  assert.equal(response.status,422);assert.deepEqual(await response.json(),{error:'note_rejected'});
 }
 assert.deepEqual((await (await handle()).json()).notes,[]);
 assert.equal((await handle({guest:'webguest1',name:'Happy',text:'圣诞快乐！'})).status,201);
 assert.equal((await handle({guest:'webguest1',name:'Happy',text:'Warm wishes'})).status,429);
 assert.deepEqual((await (await handle()).json()).notes.map(n=>n.text),['圣诞快乐！']);
});
