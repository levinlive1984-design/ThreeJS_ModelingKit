# 模型模組介面

把 `window.ModelingKitModels` 設成模型陣列。長度單位公尺、角度為度、Y 向上，建議 +Z 為正面。

```js
window.ModelingKitModels=[{
  id:'lamp', name:'檯燈', reference:['reference/front.jpg'], note:'尺寸為估算',
  fields:[{key:'arm',label:'燈臂角度 (°)',min:-30,max:60,step:1,value:20},{key:'hue',label:'主色 色相 (°)',min:0,max:360,step:1,value:10}],
  build(p,k){                                   // p：滑桿數值；k：工具（k.hsl、k.seen）
    const paint=k.seen(k.hsl(p.hue,70,50));
    return [
      {id:'base',name:'底座',shape:{type:'cylinder',r:.09,h:.02,bevel:.004,at:[0,.01,0]},color:paint,mat:'paint'},
      {id:'arm',name:'燈臂（關節）',at:[0,.02,0],joint:{type:'hinge',axis:'x',value:p.arm}},
      {id:'pole',name:'燈桿',parent:'arm',shape:{type:'cylinder',r:.008,h:.35,at:[0,.175,0]},color:'#777777',mat:'metal'}
    ];}
}];
```

模型檔在核心零件庫之後、介面之前載入，不要自己加 `<script>`。

## 契約 2：shape 與 joint（新模型用這個）

每一項是「一個形狀」或「一個關節／群組」：

| 欄位 | 說明 |
| --- | --- |
| `id`、`name` | id 固定且唯一；name 給使用者看 |
| `parent` | 父群組或關節的 id，省略為最上層 |
| `at`、`rot` | 在父層座標中的位置（公尺）與角度（度，XYZ 順序），預設都是 0 |
| `shape` | 形狀，以自己的原點和實際公尺描述。種類見 MODELING_GUIDE.md。**不用算 size 或中心點，核心會處理** |
| `joint` / `group:true` | 關節或純群組，本身沒有外形，子部件掛在它下面 |
| `color`、`mat` | 材質色與材質種類。`mat`：paint matte plastic gloss metal chrome castiron rubber wood fabric leather ceramic stone skin leaf glass water；也可直接寫 `roughness`、`metalness`、`opacity` |
| `mirror` | `'x'`，或 `{axis:'x',suffix:'-r',names:['左','右']}`：以父層的平面複製一份對稱的，連同底下所有子部件 |
| `repeat` | `{count,step}`、`{radial:'y',count}`、`{grid,step}`、`{along,count}`、`{scatter,count}`：複製成多個可單獨編輯的部件，id 依序加 `-2`、`-3` |
| `material` | 使用 `window.KitMaterialFactories[名稱]`（貼圖、自發光、頂點色） |

### 關節
| type | 參數 | 用途 |
| --- | --- | --- |
| `hinge` | `axis`、`value`（度） | 門、手臂、輪子轉向 |
| `slide` | `axis`、`value`（公尺） | 抽屜、升降、伸縮 |
| `ball` | `value:[x,y,z]`（度） | 頭、萬向座 |
| `aim` | `to`、`pin`、`stroke` | 自己的 +Z 永遠指向目標。油壓缸：缸筒和活塞桿各用一個 aim 指向對方的銷，永遠同軸 |
| `span` | `to` | 同 aim，並把 Z 方向拉長到兩端距離；子部件的 Z 用 0～1 描述。彈簧、鋼索、皮帶 |
| `fixed` | — | 不動的群組 |

- 旋轉方向用右手定則：繞 X 軸正轉時，+Y 往 +Z 倒，+Z 往下。
- **目標點**：`{in:'關節id',at:[x,y,z]}` 是那個關節座標中的點；省略 `in` 為世界座標。形狀裡的 `points` 也能寫這種點，軟管、電線就會跟著兩端走。
- **連桿**：`to:{meet:[{in:'a',at:[…],r:長度1},{in:'b',at:[…],r:長度2}],axis:'x',side:1}` 會算出兩根桿子的交點；`side` 用 1／-1 選彎向。四連桿、剪刀腳、兩段式手臂都用它。
- **連動**：在 `value` 直接寫算式，例如齒輪 `value:-p.angle*24/12`。
- `stroke:[最短,最長]` 會讓分關檢查驗證行程。長度接不上時核心不會當掉，會記在 `KitRig.last.problems`，結構關會擋下。
- 目標不可以指向自己或自己的子部件，否則會回報循環。

### 顏色
畫面的燈光會讓顏色變亮，直接填照片上的顏色會太淺。用 `k.seen('#照片上的顏色')` 換算，或照分關檢查給的建議色修改。`k.hsl(色相,鮮豔度,明亮度)` 方便做主色滑桿。

### 數量滑桿
`fields` 可以控制數量（樓層、椅腳、階梯）。核心會自動增減部件，並保留使用者改過的部分。

## 契約 1：舊格式（繼續支援，不必改寫）
部件直接寫 `geometry`（box / sphere / cylinder / cone / torus / group 或自訂）、`position`（中心）、`rotation`、`size`（各軸公尺，群組為倍率）、`color`、`opacity`、`roughness`、`metalness`、`visible`、`locked`、`parent`。同一個模型可以混用兩種寫法；`mirror`、`repeat`、`joint` 只能用在契約 2 的項目。

## 自訂形狀與材質（內建做不到時）
- `window.KitGeometryFactories.名稱=(part,THREE)=>BufferGeometry`：回傳置中、各軸單位尺寸、含法線的幾何；資料放 `geometryData`。核心依 `size` 縮放。也可以用 `KitShapes.solid({type:'mesh',vertices,faces})` 省去正規化。
- `window.KitMaterialFactories.名稱=(part,THREE)=>Material`：顏色、透明度、粗糙度、金屬度仍由核心套用。GLB 匯出包含頂點色與自發光色，不含貼圖。
- 兩者都寫在該模型的 `model.js`，不要修改 `core/`。

## 存檔 JSON（schema 1，與舊版相容）
JSON 保存 `modelId`、`values`、`parts`、`references`，必須搭配同一份 `model.js` 使用。滑桿改變時，核心只更新使用者沒動過的部分：

- 位置、角度、大小：保留使用者的差值；群組內部件只要還在原本的父群組也會更新。被移到別的群組的部件不套用位置。
- 顏色、材質、名稱、顯示：使用者改過就保留。
- 使用者刪掉的部件不會因為調滑桿而回來。
