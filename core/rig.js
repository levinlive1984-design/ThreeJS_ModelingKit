/* 模型契約 2：部件用 shape（實際公尺、自己的原點）描述，關節用 joint 宣告，最後編譯成核心原本就認得的部件。
   舊模型（契約 1，直接寫 geometry / position / size）原封不動通過，所以舊模型和舊 JSON 不必改。用法見 MODEL_CONTRACT.md。 */
(()=>{'use strict';
const T=THREE,RAD=Math.PI/180,v3=p=>new T.Vector3(p[0],p[1],p[2]),fail=m=>{throw Error('模型設定錯誤：'+m);};
const UNIT={x:[1,0,0],y:[0,1,0],z:[0,0,1]},axisOf=a=>{const v=typeof a==='string'?UNIT[a.replace('-','')]:a;if(!v)fail('軸向 '+a);return v3(v).multiplyScalar(typeof a==='string'&&a[0]==='-'?-1:1).normalize();};
/* 沒有環境貼圖時金屬度太高會變黑，所以這裡的金屬值刻意保守 */
const MATS={paint:[.55,.1],matte:[.9,0],plastic:[.5,0],gloss:[.22,.05],metal:[.45,.35],chrome:[.18,.4],castiron:[.75,.3],rubber:[.92,0],wood:[.75,0],fabric:[.96,0],leather:[.62,0],ceramic:[.25,0],stone:[.92,0],skin:[.65,0],leaf:[.8,0],glass:[.08,.05,.34],water:[.05,.05,.6]};
const isV2=q=>q&&(q.shape||q.joint||q.group||q.mirror||q.repeat||q.mat);
const isAnchor=q=>q!==null&&typeof q==='object'&&!Array.isArray(q)&&('in' in q||'meet' in q);
const mirrorM=a=>new T.Matrix4().makeScale(a==='x'?-1:1,a==='y'?-1:1,a==='z'?-1:1);

/* mirror / repeat：連同底下整串子部件一起複製，每一份都是可單獨編輯的部件 */
function expand(items){let list=items.map(q=>({...q}));const depth=q=>{let d=0,p=q.parent;while(p&&d<99){d++;p=list.find(x=>x.id===p)?.parent;}return d;};
 for(const src of list.filter(q=>q.mirror||q.repeat).sort((a,b)=>depth(b)-depth(a))){
  const family=[src];for(let i=0;i<family.length;i++)family.push(...list.filter(q=>q.parent===family[i].id));const ids=new Set(family.map(q=>q.id));
  const twin=(suffix,label,extra)=>family.map(q=>({...q,mirror:undefined,repeat:undefined,id:q.id+suffix,name:label(q.name),parent:ids.has(q.parent)&&q!==src?q.parent+suffix:q.parent,_src:q,...extra(q)}));
  const add=[];if(src.repeat){const r=src.repeat,m=KitShapes.copies(r);src._pre=m[0];for(let i=1;i<m.length;i++)add.push(...twin('-'+(i+1),n=>n+' '+(i+1),q=>({_pre:q===src?m[i]:undefined,_base:q===src})));if(m.length)src.name+=' 1';}
  if(src.mirror){const o=typeof src.mirror==='string'?{axis:src.mirror}:src.mirror,[a,b]=o.names||['','對側'],all=[...family,...add];add.push(...all.map(q=>({...q,mirror:undefined,repeat:undefined,id:q.id+(o.suffix||'-m'),name:b+q.name,parent:q.parent&&all.some(x=>x.id===q.parent)?q.parent+(o.suffix||'-m'):q.parent,_src:q,_pre:undefined,_base:false,_conj:o.axis||'x'})));for(const q of all)q._label=a+q.name;}
  list.push(...add);for(const q of list)if(q._label){q.name=q._label;delete q._label;}}
 return list;}

function solver(items){const list=expand(items),map=new Map(),world=new Map(),locals=new Map(),busy=new Set(),problems=[],joints=[];
 for(const q of list){if(!q.id||typeof q.id!=='string')fail('部件缺少 id');if(map.has(q.id))fail('部件 ID 重複 '+q.id);map.set(q.id,q);}
 const get=id=>map.get(id)||fail('找不到部件 '+id);
 const place=q=>new T.Matrix4().compose(v3(q.at||q.position||[0,0,0]),new T.Quaternion().setFromEuler(new T.Euler(...(q.rot||q.rotation||[0,0,0]).map(a=>a*RAD))),v3(q.geometry==='group'&&q.size||[1,1,1]));
 function frame(id){if(!id)return new T.Matrix4();if(world.has(id))return world.get(id);if(busy.has(id))fail('關節互相依賴，形成循環：'+[...busy,id].join(' → '));busy.add(id);const q=get(id),m=frame(q.parent).clone().multiply(local(q));busy.delete(id);world.set(id,m);return m;}
 function point(a){if(Array.isArray(a))return v3(a);if(a.meet)return meet(a);return v3(a.at||[0,0,0]).applyMatrix4(frame(a.in));}
 /* 兩根已知長度的桿子在平面上的交點：四連桿、兩段式手臂、剪刀腳都靠它 */
 function meet(o){const [p,q]=o.meet,A=point(p),B=point(q),n=axisOf(o.axis||'x').transformDirection(frame(p.in)),d=B.clone().sub(A);d.addScaledVector(n,-d.dot(n));const D=d.length(),u=d.clone().divideScalar(D||1),x=(p.r*p.r-q.r*q.r+D*D)/(2*(D||1)),h=p.r*p.r-x*x;if(h<-1e-9||D<1e-9)problems.push(`連桿長度接不上：${p.in||'世界'}（${p.r}）與 ${q.in||'世界'}（${q.r}）距離 ${D.toFixed(3)}`);
  return A.addScaledVector(u,h<0?Math.sign(x)*p.r:x).addScaledVector(n.clone().cross(u),(o.side===-1?-1:1)*Math.sqrt(Math.max(0,h)));}
 function joint(q){const j=q.joint,base=place(q),m=new T.Matrix4();if(j.type==='fixed')return base;
  if(j.type==='hinge')return base.multiply(m.makeRotationAxis(axisOf(j.axis||'x'),(j.value||0)*RAD));
  if(j.type==='slide'){const v=axisOf(j.axis||'z').multiplyScalar(j.value||0);return base.multiply(m.makeTranslation(v.x,v.y,v.z));}
  if(j.type==='ball')return base.multiply(m.makeRotationFromEuler(new T.Euler(...(j.value||[0,0,0]).map(a=>a*RAD))));
  if(j.type==='aim'||j.type==='span'){const to=point(j.to||fail(q.id+' 缺少 to')).applyMatrix4(frame(q.parent).clone().invert()),from=new T.Vector3().setFromMatrixPosition(base),z=to.sub(from),L=z.length();if(L<1e-6){problems.push(q.id+' 的兩端重疊，無法對準');return base;}z.divideScalar(L);
   let x=axisOf(j.pin||'x');x.addScaledVector(z,-x.dot(z));if(x.lengthSq()<1e-4){x=new T.Vector3(0,1,0).cross(z);if(x.lengthSq()<1e-4)x.set(1,0,0);}x.normalize();joints.push({id:q.id,type:j.type,length:L,stroke:j.stroke});if(j.stroke&&(L<j.stroke[0]-1e-6||L>j.stroke[1]+1e-6))problems.push(`${q.id} 長度 ${L.toFixed(3)} 超出行程 ${j.stroke.join('～')}`);
   const r=new T.Matrix4().makeBasis(x,z.clone().cross(x),z).setPosition(from);return j.type==='span'?r.multiply(m.makeScale(1,1,L)):r;}
  fail('沒有這種關節：'+j.type);}
 function local(q){if(locals.has(q.id))return locals.get(q.id);let m;if(q._src){m=q._base?bare(q._src).clone():local(q._src).clone();if(q._conj)m=mirrorM(q._conj).multiply(m).multiply(mirrorM(q._conj));}else m=bare(q).clone();if(q._pre)m.premultiply(q._pre);locals.set(q.id,m);return m;}
 const bares=new Map();function bare(q){if(!bares.has(q.id))bares.set(q.id,q._src?local(q._src):q.joint?joint(q):place(q));return bares.get(q.id);}
 /* 形狀資料裡的 {in, at} 換成自己座標系的數字，軟管和電線才會跟著兩端走 */
 function resolve(q){const inv=()=>frame(q.id).clone().invert(),walk=d=>{if(Array.isArray(d)){if(typeof d[0]==='number')return d;return d.map(walk);}if(isAnchor(d))return point(d).applyMatrix4(inv()).toArray().map(x=>+x.toFixed(6));if(d!==null&&typeof d==='object'){const o={};for(const k in d)if(d[k]!==undefined)o[k]=walk(d[k]);return o;}return d;};return walk(q.shape);}
 const datas=new Map();function data(q){if(!datas.has(q.id)){let d=q._src?data(q._src):resolve(q);if(q._conj)d={type:'set',mirror:q._conj,items:[d]};datas.set(q.id,d);}return datas.get(q.id);}
 return {list,frame,local,data,point,problems,joints};}

const tidy=x=>{const r=+x.toFixed(9);return r===0?0:r;};
/* 單軸轉動直接回報原本的角度，參數和部件面板才會是同一個數字 */
function angles(q,m){const plain=x=>!x||x.every(a=>!a);const j=q.joint;if(!q._pre&&!q._conj){if(!j||j.type==='fixed'||j.type==='slide')return (q._src||q).rot?.slice()||[0,0,0];if(j.type==='hinge'&&plain(q.rot)&&typeof (j.axis||'x')==='string'){const a=j.axis||'x',k='xyz'.indexOf(a.replace('-','')),o=[0,0,0];o[k]=(j.value||0)*(a[0]==='-'?-1:1);return o;}}
 const p=new T.Vector3(),r=new T.Quaternion(),s=new T.Vector3();m.decompose(p,r,s);const e=new T.Euler().setFromQuaternion(r);return [e.x,e.y,e.z].map(a=>tidy(a/RAD));}
let last={problems:[],joints:[]};
function compile(items){if(!Array.isArray(items))fail('build 必須回傳部件陣列');if(!items.some(isV2)){last={problems:[],joints:[]};return items;}
 const w=solver(items),out=[];for(const q of w.list){if(q.geometry&&!q.shape&&!q.joint&&!q.group&&!q._src&&!q._pre){const {mat,...rest}=q;const p=mat?MATS[mat]||fail('沒有這種材質 '+mat):null;out.push(p?{roughness:p[0],metalness:p[1],opacity:p[2]??1,...rest}:rest);continue;}
  const m=w.local(q),rotation=angles(q,m),pos=new T.Vector3().setFromMatrixPosition(m);let geometry='group',geometryData,size=[1,1,1];
  if(q.shape){geometryData=w.data(q);let s;try{s=KitShapes.solid(geometryData);}catch(e){fail(q.id+'：'+e.message);}size=s.size.slice();geometry='shape';pos.copy(v3(s.center).applyMatrix4(m));}
  else if(q.joint?.type==='span'||q._src?.joint?.type==='span')size[2]=new T.Vector3().setFromMatrixColumn(m,2).length();
  else if(!q.joint&&!q.group)fail(q.id+' 需要 shape、joint 或 group（mirror / repeat 不能用在舊格式部件）');
  const p=q.mat?MATS[q.mat]||fail('沒有這種材質 '+q.mat+'，可用：'+Object.keys(MATS).join(' ')):[];
  const o={id:q.id,name:q.name||q.id,geometry,parent:q.parent||null,position:pos.toArray().map(tidy),rotation,size,color:q.color,roughness:q.roughness??p[0],metalness:q.metalness??p[1],opacity:q.opacity??p[2]??1};if(geometryData)o.geometryData=geometryData;if(q.material)o.material=q.material;if(q.visible===false)o.visible=false;if(q.locked)o.locked=true;out.push(o);}
 last={problems:w.problems,joints:w.joints};return out;}
const hsl=(h,s,l)=>'#'+new T.Color().setHSL((((h%360)+360)%360)/360,s/100,l/100).getHexString();
/* 核心的燈光比較亮，畫面上看到的顏色大約是材質色的 2.4 倍（線性光）。seen('#照片上的顏色') 會換算出該填的材質色 */
const seen=(hex,gain=2.4)=>{const c=new T.Color(hex);c.setRGB(...[c.r,c.g,c.b].map(x=>Math.min(1,x/gain)));return '#'+c.getHexString();};
window.KitRig={compile,solver,seen,materials:Object.keys(MATS),hsl,get last(){return last;}};
})();
