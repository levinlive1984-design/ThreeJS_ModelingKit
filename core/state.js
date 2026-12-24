(()=>{const clone=x=>JSON.parse(JSON.stringify(x)),vec=(v,def)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?v.slice():def.slice();const validColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);const limit=(n,a,b,d)=>Number.isFinite(n)?Math.max(a,Math.min(b,n)):d;
/* 尺寸 0 或負值視為無效（0.001）；正值最小到 0.01 mm，戒指、手錶這類小零件才不會被撐厚 */
const MIN=1e-5,sizeOf=n=>n>0?Math.max(MIN,n):.001;
function normalize(p){if(!p||typeof p.id!=='string'||!p.id||typeof p.name!=='string')throw Error('部件 ID / 名稱無效');return {...p,geometry:p.geometry||'box',position:vec(p.position,[0,0,0]),rotation:vec(p.rotation,[0,0,0]),size:vec(p.size,[1,1,1]).map(sizeOf),color:validColor(p.color)?p.color:'#aabbcc',opacity:limit(p.opacity,0,1,1),roughness:limit(p.roughness,0,1,.65),metalness:limit(p.metalness,0,1,0),visible:p.visible!==false,locked:p.locked===true,parent:p.parent||null};}
const compile=parts=>window.KitRig?KitRig.compile(parts):parts;
function base(model,values){const p=Object.fromEntries(model.fields.map(f=>[f.key,limit(values?.[f.key],f.min,f.max,f.value)]));return {schema:1,modelId:model.id,values:p,parts:compile(model.build(p,window.KitRig)).map(normalize),references:(model.reference||[]).slice()};}
function validate(s,models){if(!s||s.schema!==1||!Array.isArray(s.parts)||!models.some(m=>m.id===s.modelId))throw Error('不相容的模型 JSON');const m=models.find(m=>m.id===s.modelId),r=base(m,s.values);r.parts=s.parts.map(normalize);const ids=new Set(r.parts.map(p=>p.id));if(ids.size!==r.parts.length)throw Error('部件 ID 重複');for(const p of r.parts){const seen=new Set([p.id]);let a=p.parent;while(a){if(seen.has(a)||!ids.has(a))throw Error('群組結構無效');seen.add(a);const parent=r.parts.find(q=>q.id===a);if(parent.geometry!=='group')throw Error('父部件必須是群組');a=parent.parent;}}if(Array.isArray(s.references))r.references=s.references.filter(x=>typeof x==='string'&&(/^(data:image\/(png|jpeg|webp|gif);base64,)/i.test(x)||/^reference\/[\w./-]+$/i.test(x)&&!x.includes('..')));return r;}
/* 角度：沒改過就直接用新基準；改過的保留差值。多軸同時變動時用四元數合成，避免歐拉角相加失真 */
function turn(cur,a,b){const near=cur.every((x,i)=>Math.abs(x-a[i])<1e-6);if(near)return b.slice();const moved=[0,1,2].filter(i=>Math.abs(b[i]-a[i])>1e-9);if(moved.length<2||!window.THREE)return cur.map((x,i)=>x+b[i]-a[i]);
 const R=Math.PI/180,q=r=>new THREE.Quaternion().setFromEuler(new THREE.Euler(...r.map(x=>x*R))),e=new THREE.Euler().setFromQuaternion(q(b).multiply(q(a).invert().multiply(q(cur))));return [e.x/R,e.y/R,e.z/R];}
/* 滑桿改變參數：比較新舊基準，只更新使用者沒動過的部分。
   群組內的部件只要仍在原本的父群組，位置也會更新；被使用者移到別的群組則不套用位置，避免座標錯亂。
   數量改變時（例如層數、階數）會增減部件；使用者刪掉的部件不會回來。回傳的 s.changed 只存在於當次物件，不會寫進 JSON。 */
function paramChange(s,model,key,value){const old=base(model,s.values),next=base(model,{...s.values,[key]:value}),A=new Map(old.parts.map(q=>[q.id,q])),B=new Map(next.parts.map(q=>[q.id,q]));let changed=false;s.values=next.values;
 for(const p of s.parts){const a=A.get(p.id),b=B.get(p.id);if(!a||!b)continue;
  if(b.geometry!==a.geometry&&p.geometry===a.geometry&&(b.geometry==='group')===(a.geometry==='group')){p.geometry=b.geometry;changed=true;}
  if(b.geometryData!==undefined)p.geometryData=clone(b.geometryData);const same=p.parent===b.parent;
  for(let i=0;i<3;i++){if(same)p.position[i]=Math.abs(p.position[i]-a.position[i])<1e-6?b.position[i]:p.position[i]+b.position[i]-a.position[i];p.size[i]=Math.abs(p.size[i]-a.size[i])<1e-7?b.size[i]:Math.max(MIN,p.size[i]*b.size[i]/a.size[i]);}
  p.rotation=turn(p.rotation,a.rotation,b.rotation);
  for(const k of ['color','opacity','roughness','metalness','visible','name','material'])if(p[k]===a[k]&&b[k]!==undefined)p[k]=b[k];}
 const have=new Set(s.parts.map(p=>p.id)),gone=new Set([...A.keys()].filter(id=>!B.has(id)&&have.has(id)));
 if(gone.size){for(let again=true;again;){again=false;for(const p of s.parts)if(!gone.has(p.id)&&gone.has(p.parent)){let a=p.parent;while(a&&gone.has(a)){gone.delete(a);a=s.parts.find(q=>q.id===a)?.parent;}again=true;}}s.parts=s.parts.filter(p=>!gone.has(p.id));changed=changed||gone.size>0;}
 let prev=null;for(const b of next.parts){if(!A.has(b.id)&&!have.has(b.id)&&(!b.parent||s.parts.some(p=>p.id===b.parent))){const at=s.parts.findIndex(p=>p.id===prev);s.parts.splice(at<0?s.parts.length:at+1,0,clone(b));have.add(b.id);changed=true;}if(have.has(b.id)&&!gone.has(b.id))prev=b.id;}
 Object.defineProperty(s,'changed',{value:changed,configurable:true,writable:true,enumerable:false});return s;}
window.KitState={clone,normalize,base,validate,paramChange,limit};})();
