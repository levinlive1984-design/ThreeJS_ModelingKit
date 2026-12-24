/* 旋轉體：茶壺。示範有壁厚的旋轉體（lathe + wall）、粗細變化的壺嘴（tube）、把手、可掀開的壺蓋 */
window.ModelingKitModels=[{id:'teapot',name:'陶瓷茶壺',reference:[],note:'通用造型，非照片重建',fields:[
 {key:'belly',label:'壺身半徑 (m)',min:.05,max:.1,step:.001,value:.075},{key:'height',label:'壺身高度 (m)',min:.08,max:.16,step:.001,value:.11},{key:'lid',label:'壺蓋提起 (m)',min:0,max:.08,step:.002,value:0},{key:'hue',label:'釉色 色相 (°)',min:0,max:360,step:1,value:158},{key:'light',label:'釉色 明亮度 (%)',min:5,max:85,step:1,value:52}],
build(p,k){const r=p.belly,h=p.height,c=k.seen(k.hsl(p.hue,30,p.light)),n=r*.47;return [
 {id:'body',name:'壺身',shape:{type:'lathe',smooth:true,wall:.004,seg:72,profile:[[r*.52,0],[r*.56,h*.02],[r*.86,h*.2],[r,h*.48],[r*.85,h*.8],[n+.004,h*.97],[n+.004,h]]},color:c,mat:'ceramic'},
 {id:'foot',name:'圈足',shape:{type:'cylinder',r:r*.55,inner:r*.47,h:.006,at:[0,-.002,0]},color:'#8b8475',mat:'stone'},
 {id:'spout',name:'壺嘴',shape:{type:'tube',seg:24,r:[.021,.016,.0115,.0095],scaleX:.85,points:[[0,h*.34,r*.86],[0,h*.46,r*1.22],[0,h*.78,r*1.45],[0,h*1.0,r*1.72]]},color:c,mat:'ceramic'},
 {id:'spout-hole',name:'壺嘴開口',shape:{type:'cylinder',r:.0062,h:.0016,axis:'z',at:[0,h*1.0,r*1.72],rot:[-51,0,0]},color:'#2a2622',mat:'matte'},
 {id:'handle',name:'把手',shape:{type:'tube',section:{super:[.016,.011,2.6]},r:1,points:[[0,h*.78,-r*.74],[0,h*.95,-r*1.12],[0,h*.84,-r*1.55],[0,h*.52,-r*1.62],[0,h*.27,-r*1.28],[0,h*.27,-r*.80]]},color:c,mat:'ceramic'},
 {id:'lid',name:'壺蓋（提起）',at:[0,h,0],joint:{type:'slide',axis:'y',value:p.lid}},
 {id:'lid-top',name:'蓋面',parent:'lid',shape:{type:'lathe',smooth:true,seg:64,profile:[[0,.0],[n+.007,.0],[n+.007,.0],[n+.008,.003],[n*.8,.012],[n*.3,.019],[0,.02]]},color:c,mat:'ceramic'},
 {id:'lid-rim',name:'蓋緣內圈',parent:'lid',shape:{type:'cylinder',r:n-.002,inner:n-.006,h:.012,at:[0,-.005,0]},color:'#8b8475',mat:'stone'},
 {id:'knob',name:'蓋鈕',parent:'lid',shape:{type:'lathe',smooth:true,seg:36,profile:[[0,.016],[.006,.018],[.005,.024],[.011,.031],[.009,.038],[0,.04]]},color:'#7a5a2e',mat:'ceramic'}];}}];
