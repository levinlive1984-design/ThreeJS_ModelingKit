# 模型模組介面（schema 1）

將 `window.ModelingKitModels` 設成模型定義陣列。每個模型包含唯一 `id`、`name`、`reference`（相對 `reference/` 的圖片路徑陣列）、`note`、`fields`、`build(values)`。所有可編輯部件都必須擁有穩定且唯一的 ID。不要以照片貼圖偽裝 3D。

```js
window.ModelingKitModels = [{
  id:'example', name:'範例', reference:['reference/front.jpg'],
  note:'尺寸為估算，待使用者校準',
  fields:[{key:'width',label:'寬度 (m)',min:0.1,max:2,step:0.01,value:0.6}],
  build(p){return [{id:'body',name:'本體',geometry:'box',position:[0,0.4,0],rotation:[0,0,0],size:[p.width,0.8,0.3],color:'#aabbcc'}]}
}];
```

- `geometry`: box / sphere / cylinder / cone / torus / group；進階模型可在 `window.KitGeometryFactories` 註冊 `(part, THREE) => BufferGeometry`，輸出中心對齊、各軸單位尺寸的幾何；使用 `geometryData` 傳形狀資料。幾何由核心依 `size` 縮放，Y 向上。特殊參數變化時，核心以舊/新基準的位置差與尺寸比合併既有編輯，更新 custom geometryData 並重建自訂 geometry。對已群組部件，不自動套用基準位置差，避免錯誤座標轉換；複雜關聯另寫明確建模邏輯。
- `position`, `rotation`, `size`: 各 3 個有限數值，公尺/角度/公尺，群組 size 為倍率。所有部件材質獨立。
- `opacity`, `roughness`, `metalness`: 0..1；`visible`, `locked`: 布林；`parent`: 父群組 id 或 null。禁止循環父子關係。
- JSON schema 1 保存 `modelId`, `values`, `parts`, `references`。JSON 不能代替模型模組本身。完整交付須包括共用核心及自訂工廠程式。
- 新模型交付時使用獨立 `model.js`、對應參考照片與驗收報告。照片單張無法確認的尺寸、背面與材質應明確標記估算。
