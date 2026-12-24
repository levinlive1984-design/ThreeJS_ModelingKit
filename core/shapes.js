/* 通用零件庫。部件寫 geometry:'shape'，geometryData 用 type 指定形狀，尺寸一律是實際公尺、角度是度。
   所有形狀都輸出封閉三角網格，再正規化成「置中、各軸單位尺寸」交給核心，所以 size 與 position 的規則和舊模型相同。
   清單與用法見 MODELING_GUIDE.md。特殊造型仍可用 window.KitGeometryFactories 自行註冊。 */
(()=>{'use strict';
const T=THREE,RAD=Math.PI/180,EPS=1e-9;
const v3=p=>new T.Vector3(p[0],p[1],p[2]),fail=m=>{throw Error('形狀設定錯誤：'+m);};
const num=(x,d)=>Number.isFinite(x)?x:d;

/* ---------- 三角網格小工具：一律用 Float32Array，每 9 個數字一個三角形 ---------- */
const soup=g=>{const h=g.index?g.toNonIndexed():g;return Float32Array.from(h.attributes.position.array);};
function apply(a,m){const o=new Float32Array(a.length),v=new T.Vector3(),flip=m.determinant()<0;for(let i=0;i<a.length;i+=3){v.set(a[i],a[i+1],a[i+2]).applyMatrix4(m);o[i]=v.x;o[i+1]=v.y;o[i+2]=v.z;}return flip?turn(o):o;}
function turn(a){for(let i=0;i<a.length;i+=9)for(let k=0;k<3;k++){const t=a[i+3+k];a[i+3+k]=a[i+6+k];a[i+6+k]=t;}return a;}
function join(l){let n=0;for(const a of l)n+=a.length;const o=new Float32Array(n);n=0;for(const a of l){o.set(a,n);n+=a.length;}return o;}
function volume(a){let s=0;for(let i=0;i<a.length;i+=9)s+=a[i]*(a[i+4]*a[i+8]-a[i+5]*a[i+7])-a[i+1]*(a[i+3]*a[i+8]-a[i+5]*a[i+6])+a[i+2]*(a[i+3]*a[i+7]-a[i+4]*a[i+6]);return s/6;}
const outward=a=>volume(a)<0?turn(a):a;
const euler=r=>new T.Euler(num(r?.[0],0)*RAD,num(r?.[1],0)*RAD,num(r?.[2],0)*RAD);
function matrix(d){const s=d.scale===undefined?[1,1,1]:Array.isArray(d.scale)?d.scale:[d.scale,d.scale,d.scale],m=new T.Matrix4().compose(v3(d.at||[0,0,0]),new T.Quaternion().setFromEuler(euler(d.rot)),v3(s));
 return d.mirror?m.multiply(new T.Matrix4().makeScale(d.mirror==='x'?-1:1,d.mirror==='y'?-1:1,d.mirror==='z'?-1:1)):m;}
/* 把沿 Z（或 XY 平面）做好的形狀轉到指定方向 */
const M4=(...r)=>new T.Matrix4().set(...r,0,0,0,1);
const PLANE={xy:null,zy:M4(0,0,1,0, 0,1,0,0, 1,0,0,0),xz:M4(1,0,0,0, 0,0,1,0, 0,1,0,0)};          // [a,b] → (x,y)、(z,y)、(x,z)
const AXIS={y:null,x:M4(0,1,0,0, -1,0,0,0, 0,0,1,0),z:M4(1,0,0,0, 0,0,-1,0, 0,1,0,0)};             // Y 軸 → X、Z
const orient=(a,table,key,def)=>{const k=key||def;if(!(k in table))fail('方向 '+k);return table[k]?apply(a,table[k]):a;};

/* ---------- 曲線 ---------- */
/* 保形三次內插：通過每個控制點而且不會鼓出去；連續兩個相同的點代表轉角 */
function pchip(t,y){const n=t.length;if(n<3)return x=>{const f=(x-t[0])/((t[n-1]-t[0])||1);return y[0]+(y[n-1]-y[0])*f;};
 const h=[],d=[];for(let i=0;i<n-1;i++){h.push(Math.max(EPS,t[i+1]-t[i]));d.push((y[i+1]-y[i])/h[i]);}
 const m=[0];for(let i=1;i<n-1;i++){if(d[i-1]*d[i]<=0)m.push(0);else{const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m.push((a+b)/(a/d[i-1]+b/d[i]));}}
 const end=(h0,h1,d0,d1)=>{let s=((2*h0+h1)*d0-h0*d1)/(h0+h1);if(s*d0<=0)s=0;else if(d0*d1<=0&&Math.abs(s)>3*Math.abs(d0))s=3*d0;return s;};
 m[0]=end(h[0],h[1],d[0],d[1]);m.push(end(h[n-2],h[n-3],d[n-2],d[n-3]));
 return x=>{let i=0;while(i<n-2&&x>t[i+1])i++;const u=Math.min(1,Math.max(0,(x-t[i])/h[i])),u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*y[i]+(u3-2*u2+u)*h[i]*m[i]+(3*u2-2*u3)*y[i+1]+(u3-u2)*h[i]*m[i+1];};}
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
function smoothLine(pts,steps=8,closed=false){const runs=[[pts[0]]];for(let i=1;i<pts.length;i++){if(!closed&&dist(pts[i],pts[i-1])<EPS){if(runs.at(-1).length>1)runs.push([pts[i]]);}else runs.at(-1).push(pts[i]);}
 const dim=pts[0].length,out=[];for(const r of runs){if(r.length<3&&!closed){for(const p of r)if(!out.length||dist(out.at(-1),p)>EPS)out.push(p.slice());continue;}
  const c=dim===2?new T.CatmullRomCurve3(r.map(p=>new T.Vector3(p[0],p[1],0)),closed,'centripetal'):new T.CatmullRomCurve3(r.map(v3),closed,'centripetal'),n=(closed?r.length:r.length-1)*steps;
  for(let i=0;i<=n;i++){if(closed&&i===n)break;const q=c.getPoint(i/n),p=dim===2?[q.x,q.y]:[q.x,q.y,q.z];if(!out.length||dist(out.at(-1),p)>EPS)out.push(p);}}return out;}
/* 折線的圓角：點的第 3（平面）或共同的 r 為圓角半徑 */
function fillet(pts,r,closed){const n=pts.length,dim=closed===undefined?3:2,out=[],R=i=>Array.isArray(r)?r[i]:r;for(let i=0;i<n;i++){const rad=R(i);if(!rad||(!closed&&(i===0||i===n-1))){out.push(pts[i].slice(0,dim));continue;}
  const p=v3([...pts[i].slice(0,dim),0]),a=v3([...pts[(i-1+n)%n].slice(0,dim),0]).sub(p),b=v3([...pts[(i+1)%n].slice(0,dim),0]).sub(p),la=a.length(),lb=b.length();a.normalize();b.normalize();const ang=a.angleTo(b);if(ang>Math.PI-.02||ang<.02){out.push(pts[i].slice(0,dim));continue;}
  const cut=Math.min(rad/Math.tan(ang/2),la*.499,lb*.499),rr=cut*Math.tan(ang/2),bis=a.clone().add(b).normalize(),c=p.clone().addScaledVector(bis,rr/Math.sin(ang/2)),s=p.clone().addScaledVector(a,cut).sub(c),e=p.clone().addScaledVector(b,cut).sub(c),sweep=Math.PI-ang,k=Math.max(2,Math.ceil(sweep/.26)),ax=s.clone().cross(e).normalize();
  for(let j=0;j<=k;j++){const q=s.clone().applyAxisAngle(ax,sweep*j/k).add(c);out.push([q.x,q.y,q.z].slice(0,dim));}}return out;}

/* ---------- 平面外框 ---------- */
const ring=(n,f)=>Array.from({length:n},(_,i)=>f(i*2*Math.PI/n));
const sgnpow=(x,p)=>Math.sign(x)*Math.abs(x)**p;
function outline(o){let pts;if(Array.isArray(o))o={points:o};if(o.points){pts=o.points;if(o.smooth)pts=smoothLine(pts.map(p=>[p[0],p[1]]),o.steps||8,true);else if(o.r||pts.some(p=>p[2]))pts=fillet(pts,pts.map(p=>num(p[2],o.r||0)),true);else pts=pts.map(p=>[p[0],p[1]]);}
 else if(o.svg)return svgPath(o.svg,o.steps)[0]||fail('svg 路徑沒有封閉圖形');
 else if(o.circle)pts=ring(o.seg||40,a=>[o.circle*Math.cos(a),o.circle*Math.sin(a)]);
 else if(o.ellipse)pts=ring(o.seg||48,a=>[o.ellipse[0]*Math.cos(a),o.ellipse[1]*Math.sin(a)]);
 else if(o.rect){const [w,h]=o.rect,r=o.r||0,q=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];pts=r?fillet(q,q.map(()=>r),true):q;}
 else if(o.super){const [w,h,n=4]=o.super;pts=ring(o.seg||48,a=>[w/2*sgnpow(Math.cos(a),2/n),h/2*sgnpow(Math.sin(a),2/n)]);}
 else if(o.polygon){const [n,r]=o.polygon;pts=ring(n,a=>[r*Math.cos(a+(o.turn||0)*RAD),r*Math.sin(a+(o.turn||0)*RAD)]);}
 else if(o.gear){const {teeth,r,depth,root=.62,tip=.34}=o.gear;pts=[];for(let i=0;i<teeth;i++){const s=360/teeth;for(const [k,d] of [[-root/2,0],[-tip/2,depth],[tip/2,depth],[root/2,0]])pts.push([(r-depth+d)*Math.cos((i+k)*s*RAD),(r-depth+d)*Math.sin((i+k)*s*RAD)]);}}
 else fail('外框需要 points / svg / circle / ellipse / rect / super / polygon / gear');
 const at=o.at;return at?pts.map(p=>[p[0]+at[0],p[1]+at[1]]):pts;}
/* SVG 路徑（M L H V C S Q T A Z，大小寫皆可）；座標是公尺、Y 向上 */
function svgPath(text,steps=10){const tok=text.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g)||[],loops=[];let cur=null,x=0,y=0,sx=0,sy=0,cmd='',i=0,cx=0,cy=0,last='';const n=()=>{const v=Number(tok[i++]);if(!Number.isFinite(v))fail('svg 路徑數字');return v;};
 const to=(a,b)=>{cur||(cur=[[x,y]]);if(Math.hypot(a-x,b-y)>EPS)cur.push([a,b]);x=a;y=b;},close=()=>{if(cur&&cur.length>2){if(dist(cur[0],cur.at(-1))<1e-7)cur.pop();loops.push(cur);}cur=null;};
 const cubic=(x1,y1,x2,y2,a,b)=>{const px=x,py=y;for(let k=1;k<=steps;k++){const t=k/steps,u=1-t;to(u*u*u*px+3*u*u*t*x1+3*u*t*t*x2+t*t*t*a,u*u*u*py+3*u*u*t*y1+3*u*t*t*y2+t*t*t*b);}};
 while(i<tok.length){if(/[a-zA-Z]/.test(tok[i]))cmd=tok[i++];const c=cmd.toUpperCase(),rel=cmd!==c,ox=rel?x:0,oy=rel?y:0;
  if(c==='M'){close();x=n()+ox;y=n()+oy;sx=x;sy=y;cur=[[x,y]];cmd=rel?'l':'L';}
  else if(c==='L'){const a=n()+ox,b=n()+oy;to(a,b);}else if(c==='H')to(n()+ox,y);else if(c==='V')to(x,n()+oy);
  else if(c==='C'||c==='S'){let x1,y1;if(c==='C'){x1=n()+ox;y1=n()+oy;}else{x1=/[CS]/.test(last)?2*x-cx:x;y1=/[CS]/.test(last)?2*y-cy:y;}const x2=n()+ox,y2=n()+oy,a=n()+ox,b=n()+oy;cubic(x1,y1,x2,y2,a,b);cx=x2;cy=y2;}
  else if(c==='Q'||c==='T'){let x1,y1;if(c==='Q'){x1=n()+ox;y1=n()+oy;}else{x1=/[QT]/.test(last)?2*x-cx:x;y1=/[QT]/.test(last)?2*y-cy:y;}const a=n()+ox,b=n()+oy,px=x,py=y;cubic(px+2/3*(x1-px),py+2/3*(y1-py),a+2/3*(x1-a),b+2/3*(y1-b),a,b);cx=x1;cy=y1;}
  else if(c==='A'){let rx=Math.abs(n()),ry=Math.abs(n());const f=n()*RAD,big=n(),swp=n(),a=n()+ox,b=n()+oy,px=x,py=y,cf=Math.cos(f),sf=Math.sin(f),dx=(px-a)/2,dy=(py-b)/2,x1=cf*dx+sf*dy,y1=-sf*dx+cf*dy,l=x1*x1/(rx*rx)+y1*y1/(ry*ry);if(l>1){rx*=Math.sqrt(l);ry*=Math.sqrt(l);}
   const k=(big!==swp?1:-1)*Math.sqrt(Math.max(0,(rx*rx*ry*ry-rx*rx*y1*y1-ry*ry*x1*x1)/((rx*rx*y1*y1+ry*ry*x1*x1)||1))),qx=k*rx*y1/ry,qy=-k*ry*x1/rx,t0=Math.atan2((y1-qy)/ry,(x1-qx)/rx);let dt=Math.atan2((-y1-qy)/ry,(-x1-qx)/rx)-t0;if(swp&&dt<0)dt+=2*Math.PI;if(!swp&&dt>0)dt-=2*Math.PI;
   const m=Math.max(2,Math.ceil(Math.abs(dt)/.2)),ccx=cf*qx-sf*qy+(px+a)/2,ccy=sf*qx+cf*qy+(py+b)/2;for(let j=1;j<=m;j++){const t=t0+dt*j/m;to(cf*rx*Math.cos(t)-sf*ry*Math.sin(t)+ccx,sf*rx*Math.cos(t)+cf*ry*Math.sin(t)+ccy);}}
  else if(c==='Z'){close();x=sx;y=sy;}else fail('svg 指令 '+cmd);last=c;}close();return loops;}
const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1];},0)/2;
const ccw=p=>area(p)<0?p.slice().reverse():p;
function region(d){let main,holes=(d.holes||[]).map(outline);if(d.outline?.svg||d.svg){const l=svgPath(d.outline?.svg||d.svg,d.steps).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));main=l[0]||fail('svg 路徑沒有封閉圖形');holes=[...l.slice(1),...holes];}else main=outline(d.outline||fail('缺少 outline'));
 if(main.length<3||Math.abs(area(main))<1e-12)fail('外框面積為 0');return {main:ccw(main),holes:holes.map(ccw)};}
/* 平面填滿（含孔）→ 三角形索引 */
const fill=(main,holes=[])=>T.ShapeUtils.triangulateShape(main.map(p=>new T.Vector2(...p)),holes.map(h=>h.map(p=>new T.Vector2(...p))));

/* ---------- 掃掠：把截面沿 3D 路徑推過去，管線、把手、輪胎、樹枝、象鼻都用它 ---------- */
function sweep(d){let pts=(d.points||fail('缺少 points')).map(p=>p.slice(0,3));if(pts.length<2)fail('路徑至少 2 點');const closed=!!d.closed,ctrl=pts.length;
 const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+dist(pts[i],pts[i-1]));const total=len.at(-1)||1;
 const path=d.bend?fillet(pts,d.bend):d.smooth===false?pts:smoothLine(pts,d.steps||8,closed),P=path.map(v3).filter((p,i,a)=>!i||p.distanceTo(a[i-1])>1e-7),n=P.length;
 const s=[0];for(let i=1;i<n;i++)s.push(s[i-1]+P[i].distanceTo(P[i-1]));const L=s[n-1]||1;
 const along=(v,def)=>{if(v===undefined)return ()=>def;if(typeof v==='number')return ()=>v;const t=v.length===ctrl?len.map(x=>x/total):v.map((_,i)=>i/(v.length-1));const f=pchip(t,v);return u=>f(u);};
 const rad=along(d.r,d.section?1:.01),sx=along(d.scaleX,1),sy=along(d.scaleY,1),tw=along(d.twist===undefined?0:Array.isArray(d.twist)?d.twist:[0,d.twist],0);
 const sec=d.section?ccw(outline(d.section)):ring(d.seg||14,a=>[Math.cos(a),Math.sin(a)]),m=sec.length,segs=closed?n:n-1,dir=Array.from({length:segs},(_,i)=>P[(i+1)%n].clone().sub(P[i]).normalize());
 let up=v3(d.up||[0,1,0]);if(Math.abs(up.dot(dir[0]))>.95*up.length())up=Math.abs(dir[0].z)<.9?new T.Vector3(0,0,1):new T.Vector3(1,0,0);let X=up.clone().cross(dir[0]).normalize(),Y=dir[0].clone().cross(X);const frames=[[X,Y]];
 for(let i=1;i<segs;i++){const q=new T.Quaternion().setFromUnitVectors(dir[i-1],dir[i]);X=X.clone().applyQuaternion(q);Y=Y.clone().applyQuaternion(q);frames.push([X,Y]);}
 let drift=0;if(closed){const q=new T.Quaternion().setFromUnitVectors(dir[segs-1],dir[0]),e=X.clone().applyQuaternion(q);drift=Math.atan2(e.dot(frames[0][1]),e.dot(frames[0][0]));}
 const rings=[];for(let i=0;i<n;i++){const a=closed?dir[(i-1+segs)%segs]:dir[Math.max(0,i-1)],b=closed?dir[i%segs]:dir[Math.min(segs-1,i)],k=i<segs?i:segs-1,[fx,fy]=frames[k],D=dir[k],bis=a.clone().add(b);if(bis.lengthSq()<1e-6)bis.copy(D);bis.normalize();const u=closed?i/n:s[i]/L,r=rad(u),w=tw(u)*RAD-drift*u,c=Math.cos(w),z=Math.sin(w),den=D.dot(bis);
  rings.push(sec.map(([p,q])=>{const px=p*r*sx(u),py=q*r*sy(u),o=fx.clone().multiplyScalar(px*c-py*z).addScaledVector(fy,px*z+py*c),t=-o.dot(bis)/(Math.abs(den)<.25?.25:den);return P[i].clone().add(o).addScaledVector(D,t);}));}
 if(!closed&&d.caps==='round')for(const end of [0,1]){const at=end?n-1:0,D=dir[end?segs-1:0].clone().multiplyScalar(end?1:-1),base=rings[end?rings.length-1:0],C=P[at],r=rad(end)*Math.min(sx(end),sy(end)),add=[];for(let k=1;k<=5;k++){const a=k*Math.PI/10;add.push(base.map(p=>p.clone().sub(C).multiplyScalar(Math.max(1e-4,Math.cos(a))).add(C).addScaledVector(D,r*Math.sin(a))));}if(end)rings.push(...add);else rings.unshift(...add.reverse());}
 return skin(rings,closed,d.caps===false?null:sec);}
/* 多圈截面 → 外皮；capShape 為 2D 截面，用來封兩端 */
function skin(rings,closed,capShape,capShapeEnd=capShape){const o=[],m=rings[0].length,n=rings.length,put=(...v)=>{for(const p of v)o.push(p.x,p.y,p.z);};
 for(let i=0;i<(closed?n:n-1);i++){const A=rings[i],B=rings[(i+1)%n];for(let j=0;j<m;j++){const k=(j+1)%m;if(A[j].distanceToSquared(B[k])<=A[k].distanceToSquared(B[j]))put(A[j],A[k],B[k],A[j],B[k],B[j]);else put(A[j],A[k],B[j],A[k],B[k],B[j]);}}
 if(!closed&&capShape){for(const [a,b,c] of fill(capShape))put(rings[0][c],rings[0][b],rings[0][a]);for(const [a,b,c] of fill(capShapeEnd)){const R=rings[n-1];put(R[a],R[b],R[c]);}}return Float32Array.from(o);}

/* ---------- 放樣：不同位置的截面連成一體，車身、瓶身、船殼、機翼、身體都用它 ---------- */
function resample(p,n){p=ccw(p);const c=[0,1].map(k=>(Math.min(...p.map(q=>q[k]))+Math.max(...p.map(q=>q[k])))/2);let best=-1e9,start=null;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],ya=a[1]-c[1],yb=b[1]-c[1];if((ya<=0&&yb>0)){const t=-ya/(yb-ya),x=a[0]+(b[0]-a[0])*t;if(x>best){best=x;start={i,t};}}}
 if(!start)start={i:0,t:0};const a=p[start.i],b=p[(start.i+1)%p.length],q=[[a[0]+(b[0]-a[0])*start.t,a[1]+(b[1]-a[1])*start.t]];for(let i=1;i<=p.length;i++)q.push(p[(start.i+i)%p.length]);q.push(q[0]);
 const s=[0];for(let i=1;i<q.length;i++)s.push(s[i-1]+dist(q[i],q[i-1]));const L=s.at(-1),o=[];let i=0;for(let k=0;k<n;k++){const x=L*k/n;while(i<q.length-2&&s[i+1]<x)i++;const u=(x-s[i])/((s[i+1]-s[i])||1);o.push([q[i][0]+(q[i+1][0]-q[i][0])*u,q[i][1]+(q[i+1][1]-q[i][1])*u]);}return o;}
function loft(d){const secs=d.sections||fail('缺少 sections');if(secs.length<2)fail('放樣至少 2 個截面');const raw=secs.map(q=>{let p;if(q.outline)p=outline(q.outline);else{const [w,h]=(q.size||fail('截面需要 size 或 outline')).map(x=>Math.max(1e-5,x));p=outline({super:[w,h,q.n||2],seg:d.seg||48});}
   if(q.turn){const c=Math.cos(q.turn*RAD),s=Math.sin(q.turn*RAD);p=p.map(([a,b])=>[a*c-b*s,a*s+b*c]);}const c=q.center||[0,0];return p.map(([a,b])=>[a+c[0],b+c[1]]);});
 const same=d.match??(secs.every(q=>q.outline)&&raw.every(p=>p.length===raw[0].length)),flat=raw.map(p=>same?(area(p)<0?p.slice().reverse():p):resample(p,d.seg||48));
 let list=flat.map((p,i)=>({z:secs[i].pos,p}));if(!list.every(q=>Number.isFinite(q.z)))fail('截面缺少 pos');if(list[0].z>list.at(-1).z)list.reverse();
 if(d.smooth!==false&&list.length>2){const steps=d.steps||6,out=[];let a=0;while(a<list.length-1){let b=a+1;while(b<list.length-1&&!(Math.abs(list[b].z-list[b+1].z)<EPS&&list[b].p.every((q,k)=>dist(q,list[b+1].p[k])<EPS)))b++;const run=list.slice(a,b+1);
   if(run.length<3)out.push(...run);else{const t=[0];for(let i=1;i<run.length;i++){let m=0;for(let k=0;k<run[i].p.length;k+=4)m=Math.max(m,dist(run[i].p[k],run[i-1].p[k]));t.push(t[i-1]+Math.hypot(run[i].z-run[i-1].z,m*.6)+1e-6);}const fz=pchip(t,run.map(q=>q.z)),fs=run[0].p.map((_,k)=>[0,1].map(c=>pchip(t,run.map(q=>q.p[k][c]))));for(let i=0;i<run.length-1;i++)for(let j=0;j<steps;j++){const x=t[i]+(t[i+1]-t[i])*j/steps;out.push({z:fz(x),p:fs.map(f=>[f[0](x),f[1](x)])});}out.push(run.at(-1));}
   a=b<list.length-1&&Math.abs(list[b].z-list[b+1]?.z)<EPS?b+1:b;}list=out;}
 const rings=list.map(q=>q.p.map(([a,b])=>new T.Vector3(a,b,q.z)));return orient(skin(rings,false,list[0].p,list.at(-1).p),{z:null,y:PLANE.xz,x:PLANE.zy},d.axis,'z');}

/* ---------- 旋轉體 ---------- */
const offsetLine=(p,t)=>p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=dist(a,b)||1;return [Math.max(0,q[0]-(b[1]-a[1])/l*t),q[1]+(b[0]-a[0])/l*t];});
function lathe(d){let p=(d.profile||fail('缺少 profile')).map(q=>[Math.max(0,q[0]),q[1]]);if(d.smooth)p=smoothLine(p,d.steps||8).map(q=>[Math.max(0,q[0]),q[1]]);else if(d.profile.some(q=>q[2]))p=fillet(d.profile.map(q=>[Math.max(0,q[0]),q[1]]),d.profile.map(q=>q[2]||0),false);
 if(d.wall){const off=offsetLine(p,d.wall),base=p[0][1]+d.wall,top=p.at(-1)[1];off[off.length-1][1]=top;const q=[off.at(-1)];for(let i=off.length-2;i>=0;i--){const x=off[i],y=q.at(-1);if(x[1]<base-1e-9){const u=(base-y[1])/((x[1]-y[1])||1);q.push([y[0]+(x[0]-y[0])*u,base]);break;}q.push(x);}if(top<=base||q.length<2)fail('wall 太厚');const e=q.at(-1);if(e[0]>1e-7)q.push([0,e[1]]);p=[...(p[0][0]>0?[[0,p[0][1]]]:[]),...p,...q].filter((x,i,l)=>!i||dist(x,l[i-1])>EPS);}
 const loop=dist(p[0],p.at(-1))<EPS;if(loop)p=p.slice(0,-1);const onAxis=q=>q[0]<1e-7,full=Math.abs((d.angle??360)-360)<1e-6,ang=(d.angle??360)*RAD,seg=Math.max(3,Math.ceil((d.seg||48)*Math.min(1,ang/(2*Math.PI))));
 if(!loop){const e=[];if(!onAxis(p[0])&&!d.open)e.push([0,p[0][1]]);p=[...e,...p];if(!onAxis(p.at(-1))&&!d.open)p.push([0,p.at(-1)[1]]);}
 const o=[],put=(q,a)=>o.push(q[0]*Math.sin(a),q[1],q[0]*Math.cos(a)),m=p.length;for(let i=0;i<(loop?m:m-1);i++){const a=p[i],b=p[(i+1)%m];for(let k=0;k<seg;k++){const s=(d.start||0)*RAD+ang*k/seg,t=(d.start||0)*RAD+ang*(k+1)/seg;put(a,s);put(a,t);put(b,t);put(a,s);put(b,t);put(b,s);}}
 let a=outward(Float32Array.from(o));if(!full){const c=[],f=fill(p),s=(d.start||0)*RAD,q=area(p)<0;for(const [i,j,k] of f)for(const [g,rev] of [[s,q],[s+ang,!q]]){const w=rev?[i,k,j]:[i,j,k];for(const x of w)c.push(p[x][0]*Math.sin(g),p[x][1],p[x][0]*Math.cos(g));}a=outward(join([a,Float32Array.from(c)]));}
 return orient(a,AXIS,d.axis,'y');}

/* ---------- 曲面板：用一格一格的點描出曲面，再給厚度；引擎蓋、椅殼、帆布、地形 ---------- */
function patch(d){const g=d.grid||fail('缺少 grid'),R=g.length,C=g[0].length;if(R<2||C<2||g.some(r=>r.length!==C))fail('grid 每列點數要相同，至少 2×2');const sub=d.smooth===false?1:d.steps||6;
 const cols=g.map(r=>{const f=[0,1,2].map(k=>pchip(r.map((_,i)=>i),r.map(p=>p[k])));return Array.from({length:(C-1)*sub+1},(_,i)=>f.map(h=>h(i/sub)));}),W=cols[0].length,H=(R-1)*sub+1,pts=Array.from({length:H},()=>Array(W));
 for(let j=0;j<W;j++){const f=[0,1,2].map(k=>pchip(cols.map((_,i)=>i),cols.map(r=>r[j][k])));for(let i=0;i<H;i++)pts[i][j]=new T.Vector3(...f.map(h=>h(i/sub)));}
 const t=(d.thickness||.01)/2,A=[],B=[];for(let i=0;i<H;i++){A.push([]);B.push([]);for(let j=0;j<W;j++){const u=pts[i][Math.min(W-1,j+1)].clone().sub(pts[i][Math.max(0,j-1)]),v=pts[Math.min(H-1,i+1)][j].clone().sub(pts[Math.max(0,i-1)][j]),n=u.cross(v).normalize();A[i].push(pts[i][j].clone().addScaledVector(n,t));B[i].push(pts[i][j].clone().addScaledVector(n,-t));}}
 const o=[],put=(...v)=>{for(const p of v)o.push(p.x,p.y,p.z);},quad=(a,b,c,e)=>put(a,b,c,a,c,e);for(let i=0;i<H-1;i++)for(let j=0;j<W-1;j++){quad(A[i][j],A[i][j+1],A[i+1][j+1],A[i+1][j]);quad(B[i][j],B[i+1][j],B[i+1][j+1],B[i][j+1]);}
 for(let j=0;j<W-1;j++){quad(A[0][j],B[0][j],B[0][j+1],A[0][j+1]);quad(A[H-1][j],A[H-1][j+1],B[H-1][j+1],B[H-1][j]);}for(let i=0;i<H-1;i++){quad(A[i][0],A[i+1][0],B[i+1][0],B[i][0]);quad(A[i][W-1],B[i][W-1],B[i+1][W-1],A[i+1][W-1]);}return Float32Array.from(o);}

/* ---------- 融合體：球、膠囊、方塊平滑相融或挖掉；動物、人偶、石頭、食物、把手 ---------- */
function field(items,k0){const l=items.map(q=>{const inv=matrix({at:q.at,rot:q.rot}).invert(),e=inv.elements,k=q.k??k0,op=q.op||'add';let f,box;
   if(q.capsule){const [a,b]=q.capsule,ra=q.r||fail('capsule 需要 r'),rb=q.r2??ra,ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=ab[0]**2+ab[1]**2+ab[2]**2||1;f=(x,y,z)=>{const px=x-a[0],py=y-a[1],pz=z-a[2],h=Math.min(1,Math.max(0,(px*ab[0]+py*ab[1]+pz*ab[2])/L));return Math.hypot(px-ab[0]*h,py-ab[1]*h,pz-ab[2]*h)-(ra+(rb-ra)*h);};box=[[0,1,2].map(i=>Math.min(a[i]-ra,b[i]-rb)),[0,1,2].map(i=>Math.max(a[i]+ra,b[i]+rb))];}
   else if(q.sphere||q.ellipsoid){const [a,b,c]=q.ellipsoid||[q.sphere,q.sphere,q.sphere];f=(x,y,z)=>{const p=Math.hypot(x/a,y/b,z/c),g=Math.hypot(x/a/a,y/b/b,z/c/c);return g<1e-9?-Math.min(a,b,c):p*(p-1)/g;};box=[[-a,-b,-c],[a,b,c]];}
   else if(q.box){const r=q.r||0,h=q.box.map(v=>v/2-r);f=(x,y,z)=>{const a=Math.abs(x)-h[0],b=Math.abs(y)-h[1],c=Math.abs(z)-h[2];return Math.hypot(Math.max(a,0),Math.max(b,0),Math.max(c,0))+Math.min(0,Math.max(a,b,c))-r;};box=[q.box.map(v=>-v/2),q.box.map(v=>v/2)];}
   else if(q.cylinder){const [r,h]=q.cylinder;f=(x,y,z)=>{const a=Math.hypot(x,z)-r,b=Math.abs(y)-h/2;return Math.min(0,Math.max(a,b))+Math.hypot(Math.max(a,0),Math.max(b,0));};box=[[-r,-h/2,-r],[r,h/2,r]];}
   else if(q.torus){const [R,r]=q.torus;f=(x,y,z)=>Math.hypot(Math.hypot(x,z)-R,y)-r;box=[[-R-r,-r,-R-r],[R+r,r,R+r]];}else fail('blob 項目需要 sphere / ellipsoid / capsule / box / cylinder / torus');
   const B=new T.Box3(v3(box[0]),v3(box[1])).applyMatrix4(inv.clone().invert());return {op,k,B,f:(x,y,z)=>f(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14])};});
 const B=new T.Box3();for(const q of l)if(q.op==='add')B.union(q.B);if(B.isEmpty())fail('blob 至少一個 add');
 const F=(x,y,z)=>{let d=1e9;for(const q of l){const e=q.f(x,y,z),k=q.k;if(q.op==='add'){if(d===1e9)d=e;else{const h=Math.max(0,k-Math.abs(d-e))/(k||1);d=Math.min(d,e)-h*h*k/4;}}else{const c=q.op==='cut'?-e:e,h=Math.max(0,k-Math.abs(d-c))/(k||1);d=Math.max(d,c)+h*h*k/4;}}return d;};return {F,B,k:Math.max(0,...l.map(q=>q.k))};}
function blob(d){const {F,B,k}=field(d.items||fail('缺少 items'),d.k??.02),res=Math.min(110,Math.max(12,d.res||44)),s0=B.getSize(new T.Vector3()),h=Math.max(s0.x,s0.y,s0.z)*1.02/res;B.expandByScalar(h*2+k*.25);const s=B.getSize(new T.Vector3()),nx=Math.ceil(s.x/h)+1,ny=Math.ceil(s.y/h)+1,nz=Math.ceil(s.z/h)+1,V=new Float32Array(nx*ny*nz),o=B.min,I=(x,y,z)=>x+nx*(y+ny*z);
 for(let z=0,i=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++,i++)V[i]=F(o.x+x*h,o.y+y*h,o.z+z*h);
 const idx=new Int32Array(V.length).fill(-1),P=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const c=[];let neg=0;for(let q=0;q<8;q++){const v=V[I(x+(q&1),y+(q>>1&1),z+(q>>2))];c.push(v);if(v<0)neg++;}if(!neg||neg===8)continue;let sx=0,sy=0,sz=0,n=0;for(const [a,b] of E)if(c[a]<0!==c[b]<0){const t=c[a]/(c[a]-c[b]);sx+=(a&1)+((b&1)-(a&1))*t;sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;sz+=(a>>2)+((b>>2)-(a>>2))*t;n++;}
   let px=o.x+(x+sx/n)*h,py=o.y+(y+sy/n)*h,pz=o.z+(z+sz/n)*h;const e=h*.05;for(let it=0;it<3;it++){const f=F(px,py,pz),gx=(F(px+e,py,pz)-f)/e,gy=(F(px,py+e,pz)-f)/e,gz=(F(px,py,pz+e)-f)/e,g=gx*gx+gy*gy+gz*gz;if(g<1e-6)break;const st=Math.max(-h*.5,Math.min(h*.5,f/Math.max(g,.2)));px-=gx*st;py-=gy*st;pz-=gz*st;}
   idx[I(x,y,z)]=P.length;P.push([px,py,pz]);}
 const out=[],quad=(a,b,c,e,f)=>{const q=f?[a,b,c,a,c,e]:[a,c,b,a,e,c];for(const i of q)out.push(...P[i]);};
 for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const v=V[I(x,y,z)]<0;if(v!==V[I(x+1,y,z)]<0)quad(idx[I(x,y-1,z-1)],idx[I(x,y,z-1)],idx[I(x,y,z)],idx[I(x,y-1,z)],v);if(v!==V[I(x,y+1,z)]<0)quad(idx[I(x-1,y,z-1)],idx[I(x-1,y,z)],idx[I(x,y,z)],idx[I(x,y,z-1)],v);if(v!==V[I(x,y,z+1)]<0)quad(idx[I(x-1,y-1,z)],idx[I(x,y-1,z)],idx[I(x,y,z)],idx[I(x-1,y,z)],v);}
 if(!out.length)fail('blob 沒有剩下任何實體');return Float32Array.from(out);}

/* ---------- 基本形 ---------- */
function roundBox([w,h,d],r,n=3){r=Math.min(r,w/2*.999,h/2*.999,d/2*.999);const g=new T.BoxGeometry(1,1,1,2*n+1,2*n+1,2*n+1),p=g.attributes.position,hf=[w/2-r,h/2-r,d/2-r],v=new T.Vector3();for(let i=0;i<p.count;i++){const c=[],sg=[];for(let k=0;k<3;k++){const j=Math.round((p.array[i*3+k]+.5)*(2*n+1)),neg=j<=n,a=neg?(n-j)/n:(j-n-1)/n;sg.push(neg?-1:1);c.push((neg?-1:1)*Math.tan(a*Math.PI/4));}v.set(...c).normalize();p.setXYZ(i,sg[0]*hf[0]+v.x*r,sg[1]*hf[1]+v.y*r,sg[2]*hf[2]+v.z*r);}return soup(g);}
const PRIM={
 box(d){const s=d.size||fail('box 需要 size');return d.r?roundBox(s,d.r,d.seg||3):soup(new T.BoxGeometry(...s));},
 sphere(d){const r=d.r||fail('sphere 需要 r'),a=(d.from??0)*RAD,b=(d.to??180)*RAD;if(b-a>Math.PI-1e-6)return soup(new T.SphereGeometry(r,d.seg||36,Math.ceil((d.seg||36)*.6)));const n=16,p=Array.from({length:n+1},(_,i)=>{const t=b+(a-b)*i/n;return [r*Math.sin(t),r*Math.cos(t)];});return lathe({profile:p,seg:d.seg||36});},
 cylinder(d){const r=d.r||fail('cylinder 需要 r'),r2=d.r2??r,h=(d.h||fail('cylinder 需要 h'))/2,b=Math.min(d.bevel||0,h*.9,r*.9),b2=Math.min(b,r2*.9),i=d.inner||0;const out=[...(b?[[r-b,-h],[r,-h+b]]:[[r,-h]]),...(b2?[[r2,h-b2],[r2-b2,h]]:[[r2,h]])];const p=i?[...out,[Math.min(i,r2*.98),h],[i,-h],out[0]]:out;return lathe({profile:p,seg:d.seg||36,angle:d.angle,axis:d.axis});},
 capsule(d){const {r,h}=d,n=8,c=Math.max(0,h/2-r),q=Array.from({length:n+1},(_,i)=>i*Math.PI/2/n);return lathe({profile:[...q.map(a=>[r*Math.sin(a),-c-r*Math.cos(a)]),...q.map(a=>[r*Math.cos(a),c+r*Math.sin(a)])],seg:d.seg||32,axis:d.axis});},
 torus(d){const g=soup(new T.TorusGeometry(d.R||fail('torus 需要 R'),d.r||fail('torus 需要 r'),d.seg2||14,d.seg||56));return orient(apply(g,PLANE.xz),AXIS,d.axis,'y');},
 extrude(d){const {main,holes}=region(d),depth=d.depth||fail('extrude 需要 depth'),b=Math.min(d.bevel||0,depth*.49),s=new T.Shape(main.map(p=>new T.Vector2(...p)));for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))));const g=new T.ExtrudeGeometry(s,{depth:depth-2*b,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:d.bevelSeg||2,steps:1});return orient(apply(soup(g),new T.Matrix4().makeTranslation(0,0,-(depth-2*b)/2)),PLANE,d.plane,'xy');},
 sheet(d){let p=(d.path||fail('sheet 需要 path')).map(q=>[q[0],q[1]]);const t=d.thickness||fail('sheet 需要 thickness');p=d.smooth?smoothLine(p,d.steps||8):d.bend?fillet(p,p.map(()=>d.bend),false):p;const n=p.length,o=[[],[]];for(let i=0;i<n;i++){const a=i?[p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]]:[p[1][0]-p[0][0],p[1][1]-p[0][1]],b=i<n-1?[p[i+1][0]-p[i][0],p[i+1][1]-p[i][1]]:a,la=Math.hypot(...a)||1,lb=Math.hypot(...b)||1,m=[-(a[1]/la+b[1]/lb),a[0]/la+b[0]/lb],l=Math.hypot(...m)||1,c=Math.max(.35,l/2);for(const k of [0,1])o[k].push([p[i][0]+(k?-1:1)*m[0]/l*t/2/c,p[i][1]+(k?-1:1)*m[1]/l*t/2/c]);}
  return PRIM.extrude({outline:[...o[0],...o[1].reverse()],depth:d.width||fail('sheet 需要 width'),bevel:Math.min(d.bevel||0,t*.4),plane:d.plane||'zy'});},
 lathe,tube:sweep,loft,patch,blob,
 mesh(d){const V=d.vertices||fail('mesh 需要 vertices'),o=[];for(const f of d.faces||fail('mesh 需要 faces')){let t;if(f.length<=4&&f.length>2)t=f.length===3?[[0,1,2]]:[[0,1,2],[0,2,3]];else{const p=f.map(i=>v3(V[i])),n=new T.Vector3();for(let i=0;i<p.length;i++)n.add(p[i].clone().cross(p[(i+1)%p.length]));const k=Math.abs(n.x)>Math.abs(n.y)&&Math.abs(n.x)>Math.abs(n.z)?['y','z',n.x]:Math.abs(n.y)>Math.abs(n.z)?['z','x',n.y]:['x','y',n.z],q=p.map(a=>[a[k[0]],a[k[1]]]);t=fill(q);if(k[2]<0)t=t.map(([a,b,c])=>[a,b,c]);}for(const a of t)for(const i of a)o.push(...(V[f[i]]||fail('faces 索引超出 vertices')));}return Float32Array.from(o);},
 set(d){return join((d.items||fail('set 需要 items')).map(make));}
};

/* ---------- 重複與組合 ---------- */
function random(seed){let s=(Math.floor(seed)||1)%2147483647;if(s<=0)s+=2147483646;return ()=>(s=s*16807%2147483647)/2147483647;}
function copies(r){const o=[],mv=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z);
 if(r.grid){const [a,b=1,c=1]=r.grid,s=r.step||fail('grid 需要 step');for(let i=0;i<a;i++)for(let j=0;j<b;j++)for(let k=0;k<c;k++)o.push(mv((i-(r.center===false?0:(a-1)/2))*s[0],(j-(r.center===false?0:(b-1)/2))*s[1],(k-(r.center===false?0:(c-1)/2))*s[2]));}
 else if(r.radial){const ax={x:[1,0,0],y:[0,1,0],z:[0,0,1]}[r.radial]||fail('radial 需要 x / y / z'),n=r.count,A=r.angle??360,full=Math.abs(A-360)<1e-6,c=v3(r.center||[0,0,0]);for(let i=0;i<n;i++)o.push(mv(c.x,c.y,c.z).multiply(new T.Matrix4().makeRotationAxis(v3(ax),((r.start||0)+A*i/(full?n:Math.max(1,n-1)))*RAD)).multiply(mv(-c.x,-c.y,-c.z)));}
 else if(r.along){const p=(r.smooth===false?r.along:smoothLine(r.along,12,!!r.closed)).map(v3),cl=!!r.closed;if(cl)p.push(p[0].clone());const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+p[i].distanceTo(p[i-1]));const n=r.count,L=s.at(-1);let k=0;const up=v3(r.up||[0,1,0]);for(let i=0;i<n;i++){const x=L*i/(cl?n:Math.max(1,n-1));while(k<p.length-2&&s[k+1]<x)k++;const q=p[k].clone().lerp(p[k+1],(x-s[k])/((s[k+1]-s[k])||1)),m=mv(q.x,q.y,q.z);if(r.align!==false){const z=p[k+1].clone().sub(p[k]).normalize();let X=up.clone().cross(z);if(X.lengthSq()<1e-6)X.set(1,0,0);X.normalize();m.multiply(new T.Matrix4().makeBasis(X,z.clone().cross(X),z));}o.push(m);}}
 else if(r.scatter){const q=r.scatter,f=random(q.seed||7),[a,b]=q.scale||[1,1];for(let i=0;i<r.count;i++){let p;if(q.sphere){const [x,y,z]=Array.isArray(q.sphere)?q.sphere:[q.sphere,q.sphere,q.sphere],u=f()*2-1,t=f()*2*Math.PI,rr=q.shell?1:Math.cbrt(f()),s=Math.sqrt(1-u*u);p=[x*rr*s*Math.cos(t),y*rr*u,z*rr*s*Math.sin(t)];}else p=(q.box||fail('scatter 需要 box 或 sphere')).map(v=>(f()-.5)*v);const k=a+(b-a)*f(),spin=q.spin==='y'?[0,f()*360,0]:q.spin===false?[0,0,0]:[f()*360,f()*360,f()*360];o.push(matrix({at:p,rot:spin,scale:k}));}}
 else{const s=r.step||fail('repeat 需要 step / grid / radial / along / scatter'),c=r.center?(r.count-1)/2:0;for(let i=0;i<r.count;i++)o.push(mv(s[0]*(i-c),s[1]*(i-c),s[2]*(i-c)));}
 if(o.length>5000)fail('重複數量太多');return o;}
function make(d){if(!d||!PRIM[d.type])fail('沒有這種形狀：'+(d&&d.type));let a=PRIM[d.type](d);if(d.type!=='set'&&!(d.type==='mesh'&&d.keep))a=outward(a);if(d.at||d.rot||d.scale!==undefined||d.mirror)a=apply(a,matrix(d));for(const r of [].concat(d.repeat||[]))a=join(copies(r).map(m=>apply(a,m)));return a;}

/* ---------- 法線：同一折角內平滑、超過就是硬邊；去掉零面積三角形 ---------- */
function clean(a,s){const lim=(s*s)*1e-13,o=new Float32Array(a.length);let n=0;for(let i=0;i<a.length;i+=9){const ux=a[i+3]-a[i],uy=a[i+4]-a[i+1],uz=a[i+5]-a[i+2],vx=a[i+6]-a[i],vy=a[i+7]-a[i+1],vz=a[i+8]-a[i+2];if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)>lim){for(let k=0;k<9;k++)o[n+k]=a[i+k];n+=9;}}return o.slice(0,n);}
function normals(a,crease,lo,span){const n=a.length/9,f=new Float32Array(n*3),out=new Float32Array(a.length),c=Math.cos(crease*RAD),Q=100000/(span||1),map=new Map(),keys=new Float64Array(a.length/3);
 for(let t=0;t<n;t++){const i=t*9,ux=a[i+3]-a[i],uy=a[i+4]-a[i+1],uz=a[i+5]-a[i+2],vx=a[i+6]-a[i],vy=a[i+7]-a[i+1],vz=a[i+8]-a[i+2];f[t*3]=uy*vz-uz*vy;f[t*3+1]=uz*vx-ux*vz;f[t*3+2]=ux*vy-uy*vx;for(let k=0;k<3;k++){const j=i+k*3,q=Math.round((a[j]-lo[0])*Q)+131072*(Math.round((a[j+1]-lo[1])*Q)+131072*Math.round((a[j+2]-lo[2])*Q));keys[t*3+k]=q;const l=map.get(q);if(l)l.push(t);else map.set(q,[t]);}}
 const len=new Float32Array(n);for(let t=0;t<n;t++)len[t]=Math.hypot(f[t*3],f[t*3+1],f[t*3+2])||1;
 for(let t=0;t<n;t++)for(let k=0;k<3;k++){let x=0,y=0,z=0;for(const u of map.get(keys[t*3+k]))if((f[t*3]*f[u*3]+f[t*3+1]*f[u*3+1]+f[t*3+2]*f[u*3+2])/(len[t]*len[u])>=c){x+=f[u*3];y+=f[u*3+1];z+=f[u*3+2];}const l=Math.hypot(x,y,z)||1,i=t*9+k*3;out[i]=x/l;out[i+1]=y/l;out[i+2]=z/l;}return out;}
function bounds(a){const lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];for(let i=0;i<a.length;i++){const k=i%3,v=a[i];if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}return [lo,hi];}
const cache=new Map(),SMOOTH={blob:70,loft:40,patch:50,tube:40,lathe:40};
const creaseOf=d=>d.crease??(d.type==='set'?Math.max(34,...d.items.map(creaseOf)):SMOOTH[d.type]??34);
/* 回傳 {geometry（單位尺寸）, size（公尺）, center（形狀原點到中心的位移）, triangles} */
function solid(d){const key=JSON.stringify(d);let s=cache.get(key);if(s){cache.delete(key);cache.set(key,s);return s;}
 let a=make(d);if(!a.length)fail(d.type+' 沒有產生任何面');for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i]))fail(d.type+' 含有無效數字');let [lo,hi]=bounds(a);const span=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]);a=clean(a,span);if(!a.length)fail(d.type+' 沒有體積');[lo,hi]=bounds(a);
 const size=lo.map((v,i)=>Math.max(1e-5,hi[i]-v)),center=lo.map((v,i)=>(hi[i]+v)/2),n=normals(a,creaseOf(d),lo,span),p=new Float32Array(a.length);
 for(let i=0;i<a.length;i+=3){for(let k=0;k<3;k++){p[i+k]=(a[i+k]-center[k])/size[k];n[i+k]*=size[k];}const l=Math.hypot(n[i],n[i+1],n[i+2])||1;for(let k=0;k<3;k++)n[i+k]/=l;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));s={geometry:g,size,center,triangles:a.length/9};cache.set(key,s);if(cache.size>800)cache.delete(cache.keys().next().value);return s;}
window.KitShapes={types:Object.keys(PRIM),solid,make,copies,build:p=>solid(p.geometryData).geometry};
})();
