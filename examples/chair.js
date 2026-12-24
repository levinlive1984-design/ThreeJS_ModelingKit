/* 傢俱：辦公椅。示範圓角坐墊與靠背（loft）、彎板（sheet）、放射重複（可單獨編輯的椅腳）、升降與後仰關節、數量滑桿 */
window.ModelingKitModels=[{id:'office-chair',name:'辦公椅',reference:[],note:'通用造型，非照片重建',fields:[
 {key:'height',label:'椅面高度 (m)',min:.4,max:.56,step:.01,value:.47},{key:'tilt',label:'椅背後仰 (°)',min:0,max:25,step:1,value:6},{key:'turn',label:'椅面旋轉 (°)',min:-180,max:180,step:1,value:0},{key:'legs',label:'椅腳數量',min:4,max:6,step:1,value:5},{key:'hue',label:'坐墊 色相 (°)',min:0,max:360,step:1,value:210}],
build(p,k){const cloth=k.seen(k.hsl(p.hue,38,38)),dark='#22262a',col=.09;return [
 {id:'base',name:'五爪腳座',joint:{type:'fixed'}},
 {id:'leg',name:'椅腳',parent:'base',joint:{type:'fixed'},repeat:{radial:'y',count:p.legs}},
 {id:'leg-arm',name:'椅腳橫樑',parent:'leg',shape:{type:'loft',axis:'z',sections:[{pos:.02,size:[.06,.05],center:[0,.115],n:4},{pos:.18,size:[.05,.036],center:[0,.105],n:4},{pos:.32,size:[.036,.024],center:[0,.085],n:4}]},color:dark,mat:'plastic'},
 {id:'caster',name:'輪子',parent:'leg',at:[0,.028,.31],shape:{type:'set',items:[{type:'cylinder',r:.028,h:.018,axis:'x',bevel:.004,at:[.016,0,0]},{type:'cylinder',r:.028,h:.018,axis:'x',bevel:.004,at:[-.016,0,0]},{type:'sphere',r:.027,to:95,at:[0,.012,0]},{type:'cylinder',r:.006,h:.03,at:[0,.045,0]}]},color:'#15181a',mat:'plastic'},
 {id:'hub',name:'中心座',parent:'base',at:[0,.11,0],shape:{type:'cylinder',r:.04,r2:.032,h:.08,bevel:.006},color:dark,mat:'plastic'},
 {id:'lift',name:'氣壓棒',parent:'base',shape:{type:'cylinder',r:.014,h:p.height-.18,at:[0,(p.height-.18)/2+.12,0]},color:'#c3c9cd',mat:'chrome'},
 {id:'sleeve',name:'氣壓棒套筒',parent:'base',at:[0,.2,0],shape:{type:'cylinder',r:.025,h:.13,bevel:.004},color:dark,mat:'plastic'},
 {id:'seat',name:'椅面（旋轉）',at:[0,p.height,0],joint:{type:'hinge',axis:'y',value:p.turn}},
 {id:'plate',name:'底盤',parent:'seat',at:[0,-.055,0],shape:{type:'box',size:[.2,.04,.24],r:.012},color:dark,mat:'metal'},
 {id:'cushion',name:'坐墊',parent:'seat',shape:{type:'loft',axis:'y',sections:[{pos:-.04,size:[.40,.38],n:4},{pos:-.03,size:[.46,.45],n:4.5},{pos:.0,size:[.49,.48],n:4.5},{pos:.03,size:[.47,.46],n:4.5},{pos:.045,size:[.38,.36],n:4},{pos:.048,size:[.05,.05],n:3}]},color:cloth,mat:'fabric'},
 {id:'back',name:'椅背（後仰）',parent:'seat',at:[0,-.02,-.2],joint:{type:'hinge',axis:'x',value:-p.tilt}},
 {id:'spine',name:'椅背支架',parent:'back',shape:{type:'sheet',path:[[.08,-.03],[-.07,-.03],[-.085,.2],[-.06,.42]],thickness:.012,width:.07,bend:.05,bevel:.002},color:dark,mat:'metal'},
 {id:'rest',name:'靠背',parent:'back',at:[0,.36,-.04],shape:{type:'loft',axis:'y',sections:[[-.25,.30,.02,0],[-.235,.38,.045,.004],[-.1,.43,.06,.012],[.08,.44,.052,0],[.2,.39,.046,-.014],[.255,.32,.04,-.024],[.27,.22,.016,-.027]].map(([pos,w,d,z])=>({pos,size:[w,d],n:3.6,center:[0,z]}))},color:cloth,mat:'fabric'},
 {id:'arm',name:'扶手架',parent:'seat',shape:{type:'tube',r:.011,bend:.05,points:[[.16,-.05,.02],[.275,-.05,.02],[.275,.2,.02]]},color:dark,mat:'metal',mirror:{axis:'x',suffix:'-r',names:['左','右']}},
 {id:'pad',name:'扶手墊',parent:'seat',at:[.275,.21,.02],shape:{type:'box',size:[.07,.028,.25],r:.013},color:'#1b1f22',mat:'rubber',mirror:{axis:'x',suffix:'-r',names:['左','右']}}];}}];
