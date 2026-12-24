# 通用零件與各類物件做法

目標：任何物件都用同一套零件和關節拼出來。遇到新物件時，加的是模型檔裡的資料，不是核心或 MCP 的功能。

## 1. 形狀（`shape.type`）
單位公尺。每個形狀都可以再加 `at`、`rot`、`scale`、`mirror:'x'`、`repeat`、`crease`（折角平滑度，度）。

| type | 主要參數 | 適合 |
| --- | --- | --- |
| `box` | `size:[寬,高,深]`、`r` 圓角 | 箱體、板材、按鈕 |
| `cylinder` | `r`、`r2`（上端半徑，0 為圓錐）、`h`、`inner`（空心）、`bevel`、`axis`、`angle` | 軸、桿、管、圓盤、圓台 |
| `sphere` / `capsule` / `torus` | `r`、`from`/`to`（度）／`r`,`h`／`R`,`r` | 球、半球、膠囊、圓環 |
| `extrude` | `outline`、`holes`、`depth`、`bevel`、`plane` | 有外框的板件：牆、支架、齒輪、側板 |
| `sheet` | `path`、`thickness`、`width`、`bend` | 折彎鈑金、支架、皮帶 |
| `lathe` | `profile:[[半徑,高],…]`、`smooth`、`wall`（壁厚）、`angle` | 花瓶、杯、壺、燈罩、輪胎、柱子 |
| `tube` | `points`、`r`（可給一串數字變粗細）、`section`、`bend`、`closed`、`caps:'round'`、`twist` | 管線、把手、扶手、樹枝、尾巴、窗框線條 |
| `loft` | `sections:[{pos,size:[寬,高],n,center}]`、`axis` | 截面會變化的東西：車身、瓶身、坐墊、船殼、機翼、手柄 |
| `patch` | `grid`（一列一列的 3D 點）、`thickness` | 引擎蓋、椅殼、帆布、葉子、耳朵、地形 |
| `blob` | `items`、`k`（融合程度）、`res` | 動物、人偶、石頭、食物、人體工學把手 |
| `mesh` | `vertices`、`faces` | 以上都不適合時，直接給頂點和面 |
| `set` | `items:[形狀…]` | 把多個形狀合成一個部件（螺栓組、格柵、窗框） |

**外框 `outline`**：`[[x,y],[x,y,圓角]…]`、`{points,smooth:true}`、`{svg:'M…Z'}`（Y 向上，內圈自動當孔）、`{rect:[寬,高],r}`、`{circle:r}`、`{ellipse:[a,b]}`、`{super:[寬,高,n]}`（n=2 橢圓，4 以上接近圓角方形）、`{polygon:[邊數,r]}`、`{gear:{teeth,r,depth}}`。
**`plane`**：`'xy'` 正面輪廓、`'zy'` 側面輪廓（點寫成 [前後,高]）、`'xz'` 俯視輪廓。
**轉角**：平滑曲線（`lathe`、`tube`、`loft`）裡，同一點連寫兩次就是尖角。
**`loft`**：`size` 是外接寬高，`n` 是方圓程度。每個截面都用相同點數的 `outline` 時，加 `match:true` 會點對點連接，保留稜線。
**`blob` 項目**：`{sphere:r}`、`{ellipsoid:[a,b,c]}`、`{capsule:[[起點],[終點]],r,r2}`、`{box:[…],r}`、`{cylinder:[r,h]}`、`{torus:[R,r]}`，各自可加 `at`、`rot`、`k`、`op:'cut'`（挖掉）、`op:'and'`（只留交集）。`res` 40～60 即可。
**`repeat`**：`{count,step:[x,y,z],center:true}`、`{radial:'y',count,angle,center}`、`{grid:[nx,ny,nz],step}`、`{along:[點…],count}`、`{scatter:{box|sphere,seed,scale:[小,大]},count}`，可用陣列疊加。寫在 `shape` 裡是合成同一個部件；寫在部件上是產生多個可編輯部件。

## 2. 各類物件
每一類都有可以直接看的範例。預覽：`node tools/render.cjs --file examples/chair.js --views 6`。

**傢俱**（`examples/chair.js`）：粗胚先放坐面高度、整體寬深高。板材用 `box`，軟墊用 `loft`（n 約 4），彎管用 `tube`＋`bend`，椅腳用 `repeat`。關節：升降 `slide`、後仰 `hinge`、抽屜 `slide`。

**關節機械**（`examples/robot-arm.js`）：先只放關節和代表長度的細桿，確認姿勢和照片一致，再加外殼。每段手臂一個 `hinge`，下一段掛在它底下。油壓缸用成對的 `aim`，連桿用 `meet`，軟管的 `points` 用 `{in,at}`。

**車輛**（`examples/car.js`）：先定軸距、輪徑、車高。下車身用側面輪廓 `extrude`（含輪拱）加倒角，或用 `loft` 沿車長放截面；座艙用 `loft` 沿高度放截面。輪胎用 `lathe`，輪圈用 `set`＋放射重複。左右件用 `mirror`。

**旋轉體**（`examples/teapot.js`、`examples/photo-cup/`）：`lathe`＋`smooth`＋`wall` 一次做出內外壁。壺嘴用變粗細的 `tube`。照片比對要標杯口、底部的「圓形邊緣點」，只靠輪廓會對錯俯角。

**建築**（`examples/house.js`）：每層一個群組，樓層數做成滑桿。牆是 `extrude`，門窗是 `holes`，窗框和玻璃另外做。欄杆、瓦片、階梯用 `repeat`。

**有機造型**（`examples/puppy.js`）：身體、頭、腿各自一個 `blob`，在關節處重疊；尾巴、角、藤蔓用 `tube`；耳朵、葉子、花瓣用 `patch`。植物用 `repeat` 的 `radial` 或 `scatter`。

**其他**：電器和工具＝傢俱＋旋轉體的零件；船、飛機＝`loft`＋`mirror`；鞋、包、頭盔＝`loft`／`patch`；首飾、手錶直接用實際公尺（例如 0.02），鏡頭和網格會自動換比例；大樓、橋樑也一樣。

## 3. 做不好的東西（先跟使用者說）
- **真人臉部、寫實動物、毛髮、衣物皺摺**：只能做到公仔化。需要照片等級時，建議改用掃描或照片生成網格的工具。
- **布爾運算**：板件用 `holes`，柔軟形狀用 `blob` 的 `cut`。任意兩個硬邊實體相減沒有內建，請拆件，或用 `mesh` 直接給結果。
- **貼圖、文字、商標圖案**：沒有內建字型和貼圖。簡單圖案可以用薄的 `extrude`；其他用 `KitMaterialFactories`，而且 GLB 不會帶出貼圖。
- **真實反射**：沒有環境貼圖，鏡面金屬和玻璃看起來會比照片平。`mat` 的金屬值已經調低，不要再拉高，會變黑。
- **軟性變形動畫、骨骼、碰撞**：不在範圍內。

## 4. 效能
整個模型建議 15 萬個三角形、300 個部件以內。重複的小零件用 `shape` 內的 `repeat` 合成一個部件。`blob` 的 `res` 每加倍，計算量約 8 倍。滑桿拖動時只會重算有變化的形狀。
