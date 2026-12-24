/* 真實瀏覽器測試共用：開頁、選模型、挑出要測的部件。
   KIT_URL=網址（預設開本機 index.html）  KIT_MODEL_ID=模型 id  KIT_PART=部件 id（不指定就自動挑一個點得到的部件） */
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function open(page,url){await page.goto(url||process.env.KIT_URL||pathToFileURL(path.join(__dirname,'../index.html')).href);await page.waitForFunction(()=>window.ModelingKit?.getDiagnostics().triangles>0);const want=process.env.KIT_MODEL_ID;if(want){await page.locator('#models').selectOption(want);await page.waitForFunction(id=>ModelingKit.getState().modelId===id,want);await page.waitForTimeout(200);}}
/* 挑一個沒有鎖定、從預設角度點下去就會選到自己的部件 */
async function choosePart(page){return page.evaluate(want=>{const s=ModelingKit.getState(),by=Object.fromEntries(s.parts.map(p=>[p.id,p])),free=p=>{for(let q=p;q;q=by[q.parent])if(q.locked||!q.visible)return false;return p.geometry!=='group';};if(want){if(!by[want])throw Error('找不到 KIT_PART='+want);return want;}const list=s.parts.filter(free).sort((a,b)=>!!a.parent-!!b.parent);for(const p of list){const q=ModelingKit.projectPart(p.id);if(q&&ModelingKit.partAt(q[0],q[1])===p.id)return p.id;}throw Error('找不到可以從預設角度點選的部件，請用 KIT_PART 指定');},process.env.KIT_PART||'');}
const environment=async(browser,page)=>`${process.platform} · 瀏覽器 ${browser.version()} · 真實 WebGL · ${page.url().split('?')[0].replace(/.*\//,'…/')}`;
module.exports={open,choosePart,environment};
