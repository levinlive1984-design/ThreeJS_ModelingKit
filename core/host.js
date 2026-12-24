/* 存檔與詢問的唯一出口。一般瀏覽器用下載連結；Claude 網頁的沙箱不能自行下載，改用平台的儲存功能。
   其他平台要接自己的方式時，在本檔之後覆寫 KitHost.save / choose / confirm 即可，不必改 core 其他檔案。 */
(()=>{'use strict';
const inClaude=()=>typeof window.claude?.use==='function';
function anchor(name,blob){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);return {ok:true};}
/* 平台不接受 .glb / .gltf 副檔名，包成單一檔案、不壓縮的 ZIP */
function crc(d){let n=0xffffffff;for(let i=0;i<d.length;i++){let c=(n^d[i])&255;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xedb88320:c>>>1;n=(n>>>8)^c;}return (n^0xffffffff)>>>0;}
async function zip(name,blob){const d=new Uint8Array(await blob.arrayBuffer()),n=new TextEncoder().encode(name),c=crc(d);
 const head=size=>{const b=new Uint8Array(size+n.length);b.set(n,size);return [b,new DataView(b.buffer)];};
 const [a,av]=head(30);av.setUint32(0,0x04034b50,true);av.setUint16(4,20,true);av.setUint16(6,0x800,true);av.setUint16(12,33,true);av.setUint32(14,c,true);av.setUint32(18,d.length,true);av.setUint32(22,d.length,true);av.setUint16(26,n.length,true);
 const [b,bv]=head(46);bv.setUint32(0,0x02014b50,true);bv.setUint16(4,20,true);bv.setUint16(6,20,true);bv.setUint16(8,0x800,true);bv.setUint16(14,33,true);bv.setUint32(16,c,true);bv.setUint32(20,d.length,true);bv.setUint32(24,d.length,true);bv.setUint16(28,n.length,true);
 const e=new Uint8Array(22),ev=new DataView(e.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,1,true);ev.setUint16(10,1,true);ev.setUint32(12,b.length,true);ev.setUint32(16,a.length+d.length,true);
 return new Blob([a,d,b,e],{type:'application/zip'});}
const why={declined:'已取消儲存',rate_limited:'儲存視窗還開著或按得太快，請稍等再試',too_large:'檔案太大，請降低解析度或秒數',host_unavailable:'這個 App 不能存檔，請改用電腦瀏覽器打開'};
async function claudeSave(name,blob){try{
 const api=await window.claude.use('downloads');if(!api)return {ok:false,message:'這個畫面目前不能下載檔案，請改用電腦瀏覽器登入後再試'};
 if(/\.(glb|gltf)$/i.test(name)){blob=await zip(name,blob);name=name.replace(/\.(glb|gltf)$/i,'-$1.zip');}
 await api.save({filename:name,data:blob});return {ok:true,name};
 }catch(e){return {ok:false,message:why[e?.code]||'儲存失敗：'+(e?.code||e?.message||'不明原因')};}}
/* 沙箱沒有 prompt / confirm，用同色系的小視窗代替；一般瀏覽器維持原本的詢問方式 */
function dialog(title,options){return new Promise(resolve=>{const d=document.createElement('dialog');d.className='kit-ask';const h=document.createElement('strong');h.textContent=title;d.append(h);
 const done=v=>{d.close();d.remove();resolve(v);};for(const [value,label] of options){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.value=value??'';b.onclick=()=>done(value);d.append(b);}
 d.addEventListener('cancel',e=>{e.preventDefault();done(null);});document.body.append(d);d.showModal();});}
window.KitHost={
 /* 回傳 {ok, name?, message?}；所有匯出（JSON、GLB、GLTF、截圖、PNG、GIF、影片）都走這裡 */
 async save(name,blob){return inClaude()?claudeSave(name,blob):anchor(name,blob);},
 async choose(title,options){if(inClaude())return dialog(title,[...options,[null,'取消']]);const v=prompt(title+'：'+options.map(o=>o[0]).join(' / '),options[0][0]);return options.some(o=>o[0]===v)?v:null;},
 async confirm(text){return inClaude()?await dialog(text,[[true,'繼續'],[null,'取消']])===true:confirm(text);}
};})();
