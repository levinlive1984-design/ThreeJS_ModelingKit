/* 測試共用：指定要測的模型與部件，不寫死範例。
   KIT_MODEL=模型檔路徑  KIT_MODEL_ID=模型 id  KIT_PART=部件 id（不指定就自動挑第一個可直接編輯的部件） */
const K=require('../tools/lib/kit.cjs');
function choosePart(parts,id=process.env.KIT_PART){const by=new Map(parts.map(p=>[p.id,p])),free=p=>{for(;p;p=by.get(p.parent))if(p.locked||!p.visible)return false;return true;};if(id){const p=by.get(id);if(!p)throw Error('找不到 KIT_PART='+id);return p;}const l=parts.filter(p=>p.geometry!=='group'&&free(p));return l.find(p=>!p.parent)||l[0];}
/* 同一組亂數，失敗時可以重現 */
function random(seed=7){return ()=>(seed=seed*16807%2147483647)/2147483647;}
const pickValue=(f,r)=>+(f.min+Math.round(r()*(f.max-f.min)/f.step)*f.step).toFixed(6);
const flat=s=>s.parts.map(p=>[p.id,p.parent,p.geometry,p.color,p.opacity,...[...p.position,...p.rotation.map(a=>Math.abs(Math.abs(a)-180)<1e-6?180:a),...p.size].map(x=>Math.round(x*1e5)/1e5+0),JSON.stringify(p.geometryData)]);
module.exports={...K,choosePart,random,pickValue,flat};
