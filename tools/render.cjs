/* 不需瀏覽器的預覽圖：node tools/render.cjs [--model id] [--file model/model.js] [--view 37,18] [--values '{"height":1}'] [--out qa/preview.png]
   --views 6 會一次拼出 前/側/後/俯/斜前/斜後 六個角度。 */
const K=require('./lib/kit.cjs'),png=require('./lib/png.cjs'),path=require('node:path');const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const m=K.pick(K.load(arg('file')),arg('model')),t0=Date.now(),st=KitState.base(m,JSON.parse(arg('values','{}'))),sc=K.scene(st.parts),out=path.resolve(arg('out','qa/preview.png')),[w,h]=arg('size','900x640').split('x').map(Number);
const views=arg('views')?[[0,3],[90,3],[180,3],[0,89.9],[37,18],[217,22]]:arg('view','37,18').split(';').map(v=>v.split(',').map(Number));
const ims=views.map(([yaw,pitch])=>K.render(sc,K.autoCamera(sc,{yaw,pitch},w,h),w,h));png.write(out,ims.length>1?png.sheet(ims,Math.min(3,ims.length)):ims[0]);
console.log(JSON.stringify({model:m.id,parts:st.parts.length,triangles:K.triangleCount(sc),problems:KitRig.last.problems,ms:Date.now()-t0,out}));
