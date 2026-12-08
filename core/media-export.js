'use strict';
(()=> {
const T=THREE,$=id=>document.getElementById(id);
const dialog=$('media-dialog'),format=$('media-format'),background=$('media-bg'),resolution=$('media-resolution'),fps=$('media-fps'),seconds=$('media-seconds'),motion=$('media-motion'),start=$('media-start'),close=$('media-close'),message=$('media-message'),progress=$('media-progress');
let source=null,busy=false,cancelled=false,closeWhenDone=false;
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const check=()=>{if(cancelled)throw new DOMException('已取消','AbortError');};
const blobFromCanvas=canvas=>new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('無法建立 PNG')),'image/png'));
function dimensions(){const presets={720:[1280,720],1080:[1920,1080],2160:[3840,2160]};let [w,h]=presets[resolution.value]||source.size;w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h));if(format.value!=='png'){w-=w%2;h-=h%2;}return [w,h];}
function update(){
 const f=format.value,video=f==='mp4'||f==='webm';motion.hidden=f==='png';
 background.options[0].disabled=video;if(video&&background.value==='transparent')background.value='plain';
 fps.querySelector('option[value="60"]').disabled=f==='gif';if(f==='gif'&&fps.value==='60')fps.value='30';
 const [w,h]=dimensions();const s=Number(seconds.value),rate=Number(fps.value);
 $('media-summary').textContent=w+' × '+h+(f==='png'?'':' · '+Math.round(s*rate)+' 幀 · '+s+' 秒');
 $('media-note').textContent=f==='gif'?'GIF 為 256 色、1-bit 透明；建議 720p / 15 FPS。':video?'影片不含透明背景或音軌；瀏覽器需支援對應編碼。':'PNG 保留完整 Alpha 透明度。';
}
function open(snapshot){
 if(busy||dialog.open)return;
 source=snapshot;cancelled=false;closeWhenDone=false;message.textContent='';progress.value=0;progress.hidden=true;
 background.value=snapshot.plain?'plain':'grid';update();dialog.showModal();
}
function requestClose(){if(busy){cancelled=true;closeWhenDone=true;close.disabled=true;message.textContent='取消中…';}else{dialog.close();source=null;}}
close.addEventListener('click',requestClose);dialog.addEventListener('cancel',e=>{e.preventDefault();requestClose();});
for(const el of [format,background,resolution,fps,seconds])el.addEventListener('change',()=>{if(source)update();});seconds.addEventListener('input',()=>{if(source)update();});
function makeRenderer(src,w,h,bg){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 try{
 const max=renderer.capabilities.maxTextureSize;if(w>max||h>max||w*h>3840*2160)throw Error('解析度超出裝置限制');
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(1);renderer.setSize(w,h,false);
 const scene=new T.Scene(),root=src.root.clone(true);scene.add(root);root.updateMatrixWorld(true);
 // Use the same geometry/materials and lighting; never modify or dispose shared resources.
 const lights=src.scene.children.filter(o=>o.isLight).map(o=>o.clone());for(const l of lights)scene.add(l);
 const directional=lights.find(l=>l.isDirectionalLight);
 if(directional){scene.add(directional.target);directional.castShadow=bg==='plain';
 if(bg==='plain'){
 const bounds=new T.Box3().setFromObject(root),center=bounds.isEmpty()?new T.Vector3():bounds.getCenter(new T.Vector3()),radius=Math.max(.15,bounds.isEmpty()?1:bounds.getSize(new T.Vector3()).length());
 directional.target.position.copy(center);directional.position.copy(center).addScaledVector(src.lightDirection,radius*2);
 Object.assign(directional.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:Math.max(.001,radius*.05),far:radius*5});directional.shadow.normalBias=radius*.003;directional.shadow.camera.updateProjectionMatrix();
 }else{directional.position.set(-4,8,5);directional.target.position.set(0,0,0);}}
 if(bg==='plain'){scene.background=new T.Color(0xe6e4df);const f=src.shadowFloor.clone();f.visible=true;scene.add(f);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;}
 else if(bg==='grid'){renderer.setClearColor('#1d2d3b',1);const g=src.grid.clone(),f=src.floor.clone();g.visible=f.visible=true;scene.add(g,f);}
 else renderer.setClearColor(0,0);
 const camera=src.camera.clone(),offset=camera.position.clone().sub(src.target),axis=new T.Vector3(0,1,0);
 // Keep vertical framing; widen the field of view for narrower output aspect ratios.
 const aspect=w/h,old=camera.aspect;if(aspect<old)camera.fov=Math.min(150,2*Math.atan(Math.tan(camera.fov*Math.PI/360)*old/aspect)*180/Math.PI);
 camera.aspect=aspect;camera.updateProjectionMatrix();
 const render=angle=>{camera.position.copy(offset).applyAxisAngle(axis,angle).add(src.target);camera.lookAt(src.target);renderer.render(scene,camera);return renderer.domElement;};
 return {render,dispose(){if(directional)directional.shadow.dispose();renderer.dispose();renderer.forceContextLoss();}};
 }catch(e){renderer.dispose();renderer.forceContextLoss();throw e;}
}
function setProgress(n,total){progress.value=n/total;message.textContent='產生影格 '+n+' / '+total;}
async function gifExport(r,w,h,n,rate,alpha){
 const {GIFEncoder,quantize,applyPalette}=window.KitGIF;
 const gif=GIFEncoder(),c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});
 for(let i=0;i<n;i++){
 check();ctx.clearRect(0,0,w,h);ctx.drawImage(r.render(i*Math.PI*2/n),0,0);const data=ctx.getImageData(0,0,w,h).data;
 let palette=quantize(data,alpha?255:256,{format:'rgb565'});let index=applyPalette(data,palette,'rgb565');
 if(alpha){palette=[[0,0,0],...palette];for(let p=0;p<index.length;p++)index[p]=data[p*4+3]<128?0:index[p]+1;}
 const delay=(Math.round((i+1)*100/rate)-Math.round(i*100/rate))*10;
 gif.writeFrame(index,w,h,{palette,delay,repeat:0,transparent:alpha,transparentIndex:0,dispose:alpha?2:1});
 setProgress(i+1,n);await tick();
 }
 check();gif.finish();return new Blob([gif.bytes()],{type:'image/gif'});
}
async function codecConfig(f,w,h,rate){
 if(!window.VideoEncoder||!window.VideoFrame)throw Error('此瀏覽器沒有 WebCodecs；請使用新版 Chrome 或 Edge。');
 const bitrate=Math.round(Math.min(28000000,Math.max(1500000,w*h*rate*.13)));
 const codecs=f==='mp4'?(w*h>1920*1080?['avc1.640034','avc1.4d0034','avc1.420034']:['avc1.42002a','avc1.4d002a','avc1.64002a','avc1.420034']):['vp09.00.10.08','vp8'];
 for(const codec of codecs){for(const hardwareAcceleration of ['no-preference','prefer-software']){
 const config={codec,width:w,height:h,framerate:rate,bitrate,hardwareAcceleration,latencyMode:'realtime',...(f==='mp4'?{avc:{format:'avc'}}:{})};
 try{const supported=await VideoEncoder.isConfigSupported(config);if(supported.supported)return config;}catch{}
 }}
 throw Error(f==='mp4'?'此裝置未提供 H.264 編碼器；請改用支援 H.264 的 Chrome / Edge 或輸出 WebM。':'此裝置未提供 VP8 / VP9 編碼器。');
}
async function videoExport(r,w,h,n,rate,f){
 const config=await codecConfig(f,w,h,rate);check();
 const mp4=f==='mp4',api=mp4?window.Mp4Muxer:window.WebMMuxer;
 if(!api)throw Error('影片封裝函式庫未載入');
 const target=new api.ArrayBufferTarget(),mux=new api.Muxer({target,video:{codec:mp4?'avc':config.codec==='vp8'?'V_VP8':'V_VP9',width:w,height:h,frameRate:rate},...(mp4?{fastStart:'in-memory'}:{})});
 let failure=null;const encoder=new VideoEncoder({output(chunk,meta){try{mux.addVideoChunk(chunk,meta);}catch(e){failure=e;}},error(e){failure=e;}});
 try{
 encoder.configure(config);
 for(let i=0;i<n;i++){check();if(failure)throw failure;const canvas=r.render(i*Math.PI*2/n),timestamp=Math.round(i*1000000/rate),duration=Math.round((i+1)*1000000/rate)-timestamp;
 const frame=new VideoFrame(canvas,{timestamp,duration});try{encoder.encode(frame,{keyFrame:i%(rate*2)===0});}finally{frame.close();}
 if(encoder.encodeQueueSize>6)await encoder.flush();setProgress(i+1,n);await tick();}
 check();await encoder.flush();if(failure)throw failure;check();mux.finalize();return new Blob([target.buffer],{type:mp4?'video/mp4':'video/webm'});
 }finally{if(encoder.state!=='closed')encoder.close();}
}
// Native MediaRecorder fallback is offered only when the actual requested codec/container is supported.
// It is real-time (unlike the deterministic WebCodecs primary path).
async function recorderExport(r,w,h,n,rate,f){
 const types=f==='mp4'?['video/mp4;codecs=avc1.42002a','video/mp4;codecs=avc1.420034','video/mp4;codecs=avc1']:['video/webm;codecs=vp8','video/webm;codecs=vp9'];
 const mime=window.MediaRecorder&&types.find(t=>MediaRecorder.isTypeSupported(t));if(!mime)throw Error('此瀏覽器不支援指定影片編碼；請使用新版 Chrome / Edge。');
 const canvas=r.render(0),stream=canvas.captureStream(0),track=stream.getVideoTracks()[0],chunks=[],rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.round(Math.max(1500000,w*h*rate*.13))});let failure=null;
 const done=new Promise(resolve=>{rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onerror=e=>{failure=e.error||Error('影片錄製失敗');};rec.onstop=resolve;});
 let started=false;try{rec.start();started=true;const startTime=performance.now();
 for(let i=0;i<n;i++){check();if(failure)throw failure;r.render(i*Math.PI*2/n);track.requestFrame();setProgress(i+1,n);await new Promise(resolve=>setTimeout(resolve,Math.max(0,startTime+(i+1)*1000/rate-performance.now())));}
 }finally{try{if(started){if(rec.state!=='inactive')rec.stop();await done;}}finally{stream.getTracks().forEach(t=>t.stop());}}
 check();if(failure)throw failure;const blob=new Blob(chunks,{type:f==='mp4'?'video/mp4':'video/webm'});if(!blob.size)throw Error('影片編碼未產生資料');return blob;
}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
start.addEventListener('click',async()=>{
 if(busy||!source)return;
 const f=format.value,bg=background.value,[w,h]=dimensions(),rate=Number(fps.value),s=Number(seconds.value),n=Math.round(s*rate);
 if(f!=='png'&&(!Number.isInteger(s)||s<2||s>20||![15,24,30,60].includes(rate))){message.textContent='請輸入 2–20 秒的整數秒數';return;}
 let r;busy=true;cancelled=false;closeWhenDone=false;start.disabled=true;close.textContent='取消輸出';progress.hidden=false;progress.value=0;message.textContent='準備輸出…';
 const controls=[format,background,resolution,fps,seconds];controls.forEach(el=>el.disabled=true);
 try{await tick();check();r=makeRenderer(source,w,h,bg);let blob,route='';
 if(f==='png')blob=await blobFromCanvas(r.render(0));
 else if(f==='gif')blob=await gifExport(r,w,h,n,rate,bg==='transparent');
 else{try{blob=await videoExport(r,w,h,n,rate,f);route=' · WebCodecs 逐幀';}catch(e){check();message.textContent='原生逐幀編碼不可用，改用瀏覽器即時錄製…';blob=await recorderExport(r,w,h,n,rate,f);route=' · 即時錄製備援';}}
 check();download(blob,source.name+'-'+bg+(f==='png'?'':'-360')+'.'+f);progress.value=1;message.textContent='已產生 '+(blob.size/1048576).toFixed(2)+' MB · '+f.toUpperCase()+route;
 }catch(e){message.textContent=e.name==='AbortError'?'已取消':'輸出失敗：'+e.message;}
 finally{r?.dispose();busy=false;start.disabled=false;close.disabled=false;close.textContent='關閉';controls.forEach(el=>el.disabled=false);if(closeWhenDone){dialog.close();source=null;}}
});
window.KitMediaExport={open};
})();
