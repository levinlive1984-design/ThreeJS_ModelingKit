/* 車輛：小型掀背車。示範車身放樣（loft）、玻璃、輪拱、可轉向的前輪、可開的車門、四輪重複 */
window.ModelingKitModels=[{id:'hatchback',name:'小型掀背車',reference:[],note:'通用造型，沒有品牌與標誌',fields:[
 {key:'length',label:'車長 (m)',min:3.2,max:4.6,step:.05,value:3.8},{key:'steer',label:'前輪轉向 (°)',min:-35,max:35,step:1,value:18},{key:'door',label:'車門開啟 (°)',min:0,max:65,step:1,value:0},{key:'wheel',label:'車輪半徑 (m)',min:.26,max:.36,step:.01,value:.31},{key:'hue',label:'車色 色相 (°)',min:0,max:360,step:1,value:200},{key:'light',label:'車色 明亮度 (%)',min:5,max:80,step:1,value:38}],
build(p,k){const L=p.length/2,W=.84,paint=k.seen(k.hsl(p.hue,70,p.light)),dark='#1a1d20',glass='#1d2c33',R=p.wheel,wb=L*.66,G=.2;
 /* 側面輪廓挖出輪拱，再用上下兩段放樣做出車身腰線 */
 const arch=(z)=>{const r=R+.055,o=[];for(let i=0;i<=14;i++){const a=Math.PI*(1-i/14);o.push([z+r*Math.cos(a),Math.max(G,R+r*Math.sin(a))]);}return o;};
 const low=[[-L+.06,G],...arch(-wb),...arch(wb),[L-.08,G],[L-.01,G+.12],[L,.52],[L-.05,.66],[L-.34,.735],[L-.92,.86],[-L+.10,.90],[-L+.01,.82],[-L,.42]];
 return [
 {id:'body',name:'車身',joint:{type:'fixed'}},
 {id:'shell',name:'下車身',parent:'body',shape:{type:'extrude',plane:'zy',outline:low,depth:W*2,bevel:.07,bevelSeg:4,crease:50},color:paint,mat:'gloss'},
 {id:'cabin',name:'座艙玻璃',parent:'body',shape:{type:'loft',axis:'y',match:true,sections:[[.84,-L+.08,L-.88,.80],[1.12,-L+.22,L-1.22,.72],[1.36,-L+.44,L-1.62,.61],[1.40,-L+.52,L-1.72,.56]].map(([pos,a,b,w])=>({pos,outline:{points:[[-w,a,.16],[w,a,.16],[w,b,.22],[-w,b,.22]]}}))},color:glass,roughness:.12,metalness:.1},
 {id:'roof',name:'車頂',parent:'body',shape:{type:'loft',axis:'y',match:true,sections:[[1.375,-L+.36,L-1.62,.615],[1.41,-L+.38,L-1.66,.605],[1.45,-L+.52,L-1.84,.50]].map(([pos,a,b,w])=>({pos,outline:{points:[[-w,a,.14],[w,a,.14],[w,b,.2],[-w,b,.2]]}}))},color:paint,mat:'gloss'},
 {id:'pillar-a',name:'前柱',parent:'body',shape:{type:'tube',section:{rect:[.045,.075],r:.015},smooth:false,points:[[.735,.84,L-.96],[.565,1.375,L-1.69]]},color:paint,mat:'gloss',mirror:{axis:'x',suffix:'-r',names:['左','右']}},
 {id:'pillar-b',name:'中柱',parent:'body',shape:{type:'tube',section:{rect:[.03,.08],r:.01},smooth:false,points:[[.80,.84,-.12],[.605,1.385,-.12]]},color:dark,mat:'plastic',mirror:{axis:'x',suffix:'-r',names:['左','右']}},
 {id:'pillar-c',name:'後柱',parent:'body',shape:{type:'tube',section:{rect:[.05,.20],r:.02},smooth:false,points:[[.755,.84,-L+.20],[.57,1.375,-L+.55]]},color:paint,mat:'gloss',mirror:{axis:'x',suffix:'-r',names:['左','右']}},
 {id:'door',name:'車門（關節）',parent:'body',at:[W-.01,0,L-1.02],joint:{type:'hinge',axis:'y',value:-p.door},mirror:{axis:'x',suffix:'-r',names:['左','右']}},
 {id:'door-skin',name:'車門板',parent:'door',shape:{type:'extrude',plane:'zy',outline:{points:[[-.03,.32,.03],[-.03,.80,.03],[-(L*.55),.83,.03],[-(L*.55),.32,.03]]},depth:.03,bevel:.008},color:paint,mat:'gloss'},
 {id:'door-handle',name:'門把',parent:'door',at:[.022,.72,-(L*.55)+.16],shape:{type:'box',size:[.022,.028,.15],r:.01},color:dark,mat:'plastic'},
 {id:'mirror',name:'後照鏡',parent:'door',at:[.10,.90,-.10],shape:{type:'set',items:[{type:'box',size:[.17,.11,.08],r:.03},{type:'box',size:[.09,.03,.04],r:.01,at:[-.1,-.04,0]}]},color:paint,mat:'gloss'},
 {id:'front-axle',name:'前輪（轉向）',parent:'body',at:[W-.10,R,wb],joint:{type:'hinge',axis:'y',value:p.steer}},
 {id:'rear-axle',name:'後輪',parent:'body',at:[W-.10,R,-wb],joint:{type:'fixed'}},
 {id:'front-axle-r',name:'右前輪（轉向）',parent:'body',at:[-W+.10,R,wb],joint:{type:'hinge',axis:'y',value:p.steer}},
 {id:'rear-axle-r',name:'右後輪',parent:'body',at:[-W+.10,R,-wb],joint:{type:'fixed'}},
 ...['front-axle','rear-axle','front-axle-r','rear-axle-r'].flatMap(a=>{const s=a.endsWith('-r')?-1:1,n={'front-axle':'左前','rear-axle':'左後','front-axle-r':'右前','rear-axle-r':'右後'}[a];return [
  {id:a+'-tire',name:n+'輪胎',parent:a,shape:{type:'lathe',axis:'x',seg:56,profile:[[R*.66,-.09],[R*.93,-.095,.03],[R,-.07,.02],[R,.07,.02],[R*.93,.095,.03],[R*.66,.09],[R*.66,-.09]]},color:'#141516',mat:'rubber'},
  {id:a+'-rim',name:n+'輪圈',parent:a,rot:[0,s>0?0:180,0],shape:{type:'set',items:[{type:'cylinder',axis:'x',r:R*.68,inner:R*.6,h:.17},{type:'cylinder',axis:'x',r:R*.16,h:.05,at:[.05,0,0],bevel:.01},{type:'box',size:[.03,R*.56,.05],r:.01,at:[.05,R*.36,0],repeat:{radial:'x',count:5}},{type:'cylinder',axis:'x',r:R*.61,h:.02,at:[-.04,0,0]}]},color:'#7d8488',mat:'metal'}];}),
 {id:'arch-liner',name:'輪拱內襯',parent:'body',shape:{type:'box',size:[W*2-.5,.34,L*2-.5],at:[0,.42,0]},color:'#0f1112',mat:'matte'},
 {id:'head',name:'頭燈',parent:'body',shape:{type:'box',size:[.34,.12,.10],r:.04,at:[.58,.60,L-.055],rot:[-14,16,0]},color:'#b9bfc0',mat:'gloss',mirror:{axis:'x',suffix:'-r',names:['左','右']}},
 {id:'tail',name:'尾燈',parent:'body',shape:{type:'box',size:[.13,.26,.07],r:.025,at:[.70,.70,-L+.03]},color:'#a51a17',mat:'gloss',mirror:{axis:'x',suffix:'-r',names:['左','右']}},
 {id:'grille',name:'進氣格柵',parent:'body',shape:{type:'set',items:[{type:'box',size:[.95,.10,.03],r:.012,at:[0,.36,L-.005]},{type:'box',size:[.55,.012,.02],at:[0,.545,L],repeat:{count:3,step:[0,.03,0]}}]},color:dark,mat:'plastic'},
 {id:'plate',name:'空白車牌',parent:'body',shape:{type:'box',size:[.38,.12,.012],at:[0,.40,-L-.004]},color:'#8f8f8a',mat:'matte'},
 {id:'bumper',name:'後保桿飾條',parent:'body',shape:{type:'box',size:[1.35,.10,.04],r:.015,at:[0,.29,-L+.0]},color:dark,mat:'plastic'}];}}];
