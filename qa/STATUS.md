# v0.1.0-alpha.7｜通用建模、分關檢查、照片自我檢驗（真實瀏覽器驗收待補）

**已測（雲端 Linux，Node.js）**
- 形狀 36 種案例全部封閉、法線朝外、尺寸正確；關節 16 項通過，六個範例各 150 組隨機姿勢都能建出且不脫開。
- 核心 19 項（桌子、電風扇）；六個範例、文件裡的檯燈範例和 v0.1.0 挖土機模型各 13 項通過。
- 照片比對 10 項：已知相機可反推到 2 度內；故意把車長做錯 7%、12%、16% 都抓得到；顏色做錯抓得到；正確的模型不會被誤判。
- 真實 `index.html` 加真實 WebGL（headless-gl + jsdom，不是瀏覽器）：桌子、電風扇、椅子、機械手臂、車、茶壺、房子、小狗、咖啡杯、舊挖土機，每個 52～63 項通過。含開頁大小、自動旋轉一圈不裁切、場景素面、成品展示、PNG／GIF、JSON、GLB／GLTF，並逐張目視。
- 相容性：桌子與挖土機在相同鏡頭下，新舊核心的 WebGL 畫面差 0 個像素；120 組滑桿數值算出的部件資料完全相同；alpha.6 真實瀏覽器匯出的 JSON 可載入。
- 真實照片走完四關：`examples/photo-cup/`（特徵點平均差 0.2%、輪廓重疊 97.4%、平均色差 4.2）。

**還沒測（需要真實 Chrome／Edge）**
- 桌機與手機的實際版面、觸控、MP4／WebM 輸出、GitHub Pages。`tests/browser-qa.cjs`、`media-qa.cjs`、`media-edge-qa.cjs` 已改寫但尚未在真實瀏覽器跑過；`qa/browser/` 與 `qa/media/` 內的截圖和報告仍是 alpha.6 的紀錄。
- 正式 Cloudflare 部署與 Claude／ChatGPT 重新連線。Worker 1.4.0 只在本機以 37 項測試驗證。

**已知限制**
- 真人臉、寫實動物、毛髮、布料皺褶只能做到公仔程度。任意兩個硬邊實體互相挖洞、貼圖文字與商標、鏡面倒影不支援。
- 一張照片無法證明背面、底部、實際公尺數；正面照抓不到深度錯誤。

---

# v0.1.0-alpha.6 | 多媒體輸出及 MCP 更新

- Windows／Chrome Headless／Node.js v24.21.0／現有 Playwright，獨立測試環境、真實 WebGL2；預檢 12 triangles 與 RGBA [72,210,202,255]。
- 原有核心 13 項、Playwright 搜尋 5 項、瀏覽器回歸 33 項通過（真實模型、視角、旋轉、場景、Gizmo、參數、JSON、GLB/GLTF、桌機／手機視窗）。
- media-qa.cjs：21 項通過，file:// 720p PNG（透明/素面）、GIF（透明/素面、30 幀）、H.264 MP4（avc1/avcC、解碼、2 秒、旋轉）、WebM、取消、桌機/手機視窗和模型資料不變。
- media-edge-qa.cjs：9 項通過，localhost 靜態 HTTP、舊截圖、4K 網格 PNG、展示與編輯狀態、MP4 透明禁用、H.264 WebCodecs 逐幀及強制 MediaRecorder H.264 備援。
- 介面實際截圖檢視：1366×720、390×844、844×390；透明和素面 PNG 已目視檢查。使用工具包示例桌子，未改模型程式或 Three.js。
- MCP v1.2.0：原 Worker SHA256 與上傳檔相同；19 項 Node Request/Response 測試通過（legacy/modern 初始化、6 工具、版本及可選 commit）。未直接部署 Cloudflare。
- 限制：未測正式 GitHub Pages、Cloudflare 部署或手機實機；720p 影片/GIF 實測，4K 影片及長動畫全組合未測。瀏覽器無 H.264 時顯示錯誤，無 FFmpeg.wasm；即時備援可能掉幀。Python Playwright 未安裝，使用既有 Node Playwright 等效測試展示狀態，未執行 Python 專用測試。照片建模精度不在此次範圍。
- 版本與測試：共用核心更新 alpha.6；未改遠端 GitHub／Cloudflare 或原 ZIP。QA 實際檔案另存證據 ZIP。

---

# v0.1.0-alpha.5｜成品展示模式（部分驗收／開發預覽）

- 以 alpha.4 覆蓋版為基礎，僅新增右側中央成品展示／返回編輯切換與配套 CSS、JS、測試和文件。預設編輯模式；展示全視窗、收起頂部與右側編輯控制、底部狀態及選取輔助，暫時啟用素面和實體材質，返回時還原原編輯顯示設定，保留選取、模型參數及復原歷史；展示期間仍可旋轉、縮放、重置、截圖、場景切換。展示中的相機操作會保留，非模型修改。
- TDD：原 alpha.4 先執行新增測試，因缺少展示按鈕而失敗；實作後通過。原回歸背景點擊座標位於新增側邊按鈕，改測未遮擋的背景，未改原測試目的。
- Python Playwright + Chromium：40 項展示模式及 42 項原操作回歸全數通過，0 JS 例外；使用 renderer 替身，Three.js 幾何／投影／狀態為原實作。截圖與元素量測確認 1703×844、390×844、844×390 展示模式填滿視窗、按鈕皆在畫面內且無外層捲軸；復原編輯後畫布矩形與原版一致。報告 qa/presentation-logic/report.json、qa/logic-only/report.json。
- Node 核心 13 項與環境搜尋 5 項通過；原 Three.js classic script 棄用提示仍存在。
- 阻礙：Remote Desktop Commander 所有裝置離線；獨立 Chromium WebGL1、WebGL2 context 探針均為 false。真實模型渲染、陰影與參考圖像素比對未完成，非正式全驗收版。未更新線上 MCP Worker、未操作使用者電腦、未測實機手機或 GitHub Pages。
- 覆蓋 alpha.4：解壓至 ThreeJS_ModelingKit-main 根目錄。測試腳本可在具備 Python Playwright 的環境以 `python tests/test_presentation.py` 重跑真實 WebGL 驗收；`KIT_LOGIC_ONLY=1` 僅作替代渲染邏輯測試。

---

# v0.1.0-alpha.4｜展示模式更新（部分驗收／開發預覽）

- 變更：右下角工具列加入「自動旋轉」與「場景素面」。預設皆關閉；維持原版網格及相機，素面採椅子參考的暖灰背景與地面陰影設定。旋轉相機而非模型，手動選取、拖曳、固定視角、重置視角會停止；不改 JSON schema 或匯出資料。
- 測試先行：新增開關測試在 alpha.3 原版因缺少按鈕而失敗，實作後重跑通過。
- Node.js：原有 13 項核心回歸及 5 項 Playwright 搜尋測試通過。Three.js r152 的 classic script deprecation 提示為原有相依套件警告。
- Chromium + Python Playwright：42 項 UI／真實 Three.js 幾何與狀態測試通過，使用 renderer 替身（非 WebGL 渲染），無 JS 例外。測試涵蓋新開關、視角、線框獨立性、匯出、復原、照片疊圖及桌機／手機視窗。按鈕矩形與無外層捲軸在 390×844、844×390、1280×637 驗證。報告：qa/logic-only/report.json。
- 阻礙：Remote Desktop Commander 的所有裝置離線；內部 Chromium file:// 回報 ERR_BLOCKED_BY_ADMINISTRATOR，獨立 WebGL1/WebGL2 探針均無法取得 context。原始 Three.js renderer 初始化也失敗。未更改系統政策。
- 未驗證：真正 WebGL 畫面、地面陰影像素、與椅子照片的視覺比對、Windows 真機、正式 GitHub Pages、實機手機。Node 版 browser-qa 已增加新功能測試，尚未在有 WebGL 的環境執行。不能視為正式驗收完成。MCP Worker 原始碼不在此次 ZIP 中，未更新或部署線上 MCP。
- 覆蓋包僅包含此次變更檔及測試報告；使用原始工具包解壓目錄為根層，無需安裝新執行依賴。不含替身截圖，避免混淆真實渲染證據。

---

# v0.1.0-alpha.3｜遠端安全規則更新

新增 REMOTE_DESKTOP_RULES.md，將原始六條終端操作限制逐條同步到 README、AI_RULES、SKILL；區分從零建模／大幅重建與普通修改。僅文件、版本標記更新，不修改模型、渲染、測試腳本或操作介面。歷史渲染驗收狀態不變；MCP 尚未部署。

# v0.1.0-alpha.2｜環境安裝與預檢文件更新

本次新增 README 安裝清單、AI 自動檢測與安裝協助規則、Playwright 既有套件搜尋與 Chrome/Edge 啟動備援。新增 5 項搜尋測試（全數通過），原有 13 項核心回歸通過。先前遠端實測已找到 npm `_npx` 快取中的 Playwright 1.64.0-alpha，成功啟動 Chrome、WebGL2 綠色像素讀取與 PNG 截圖；不需重裝。此次更新的完整預檢腳本尚未在遠端重跑。未修改模型幾何或介面（僅版本標記）。MCP 未部署、未註冊；以下保留原預覽版歷史驗收紀錄。

## v0.1.0-alpha.1 歷史紀錄

- 原始 `PassengerCarModel.zip`：保留 Three.js r152 和原版介面基礎，未改動原檔。
- Node.js 真實 Three.js 幾何、Raycaster、參數與 GLB/GLTF 匯出：13 項通過；另用 trimesh 重新載入 GLB，5 個網格，實際尺寸 X=1.4m、Y=1.1m、Z=0.6m。
- Chromium / Playwright 邏輯檢查：24 項通過（僅 UI、真實 Three.js 數學、狀態及幾何；renderer 替身，**非 WebGL 渲染驗收**）。
- ChatGPT 內部 Chromium 開啟 file:// 及本地 HTTP 網址均回報 ERR_BLOCKED_BY_ADMINISTRATOR，about:blank WebGL2 探針未建立 context。未改動系統限制。
- Remote Desktop Commander：裝置在線、Node v24.21.0、npm 11.19.0、既有 Chrome / Edge 可用；npx --no-install playwright 顯示目前環境缺少套件。遠端獨立 Chrome Headless WebGL probe 回傳 webgl:true / renderer:WebKit WebGL。未測試完整工具包（目前未完成向遠端傳輸），未安裝套件、未改系統政策。
- 尚待：完整工具包 WebGL screenshot、與實拍照片同視角比較、Windows 實際操作及正式 GitHub Pages 部署。無照片來源的範例桌子與電風扇不可視為照片還原。
- 設計取捨：保留原有 r152 classic script；官方 TransformControls/GLTFExporter 未取得匹配版依賴，故本預覽以 Raycaster、投影軸控制及自製靜態 glTF 匯出器實作；非等比縮放固定局部軸；自訂模型需編寫模組。正式版仍須通過真實渲染驗收。
