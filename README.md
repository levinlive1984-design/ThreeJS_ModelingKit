# ThreeJS_ModelingKit · AI 通用 3D 建模工具包

版本：v0.1.0-alpha.6（開發版；多媒體輸出已於 Windows Chrome 真實 WebGL 驗收。照片建模精度及公開部署不在本次驗收範圍）。

以 PassengerCarModel P07 的 Three.js r152、介面色系及欄位生成模式為基準，原專案未修改。左側是真實 Three.js 場景，右側為參考照片、模型結構樹、自訂參數及選取部件的 XYZ / 材質控制。示例桌子和電風扇是程序幾何，不是單張照片重建結果；桌子的參考圖是標明「非實拍」的示意圖。

## 遠端開發安全守則（強制）

從零依照片建模及大幅重建必須使用 Remote Desktop Commander；一般既有模型參數、顏色或程式邏輯修改不強制使用。每次遠端操作均須遵守以下規則：

- 透過終端指令、PowerShell、Node.js、Python 等工具執行工作。
- 優先使用 Chrome Headless 或 Playwright 進行背景瀏覽器測試。
- 禁止控制我的實體滑鼠及鍵盤。
- 禁止搶占視窗焦點或干擾我正在使用的桌面。
- 禁止擅自關閉我正在使用的程式。
- 測試瀏覽器必須使用獨立的使用者設定檔及暫存工作目錄。

只關閉本次測試自行啟動的程序，不接管使用者正在使用的瀏覽器。完整規則見 [REMOTE_DESKTOP_RULES.md](REMOTE_DESKTOP_RULES.md)。

## 第一次使用：安裝清單（Windows；從零建模／大幅重建）

**可以先自行準備，也可以完全不看本說明，直接在 ChatGPT 呼叫已連接的 @ThreeJS_ModelingKit。** GPT 必須先檢測環境，找到缺項後協助安裝，再開始正式建模。此呼叫方式需待後續 MCP 部署、連接及驗收完成才可用。

| 勾選 | 必要工具 | 安裝方式 |
| --- | --- | --- |
| ☐ | Remote Desktop Commander（ChatGPT 外掛） | [官方 ChatGPT 安裝入口](https://desktopcommander.app/mcp/chatgpt/)，連接並授權 |
| ☐ | Desktop Commander Remote（電腦端） | [官方連線教學](https://desktopcommander.app/help/devices/connect-computer)，依指示安裝、驗證裝置並保持在線 |
| ☐ | Node.js + npm | [下載 LTS](https://nodejs.org/en/download/)，使用預設安裝選項，npm 隨附 |
| ☐ | Google Chrome 或 Microsoft Edge（擇一） | [Chrome](https://www.google.com/chrome/) ／ [Edge](https://www.microsoft.com/edge)，已有可用瀏覽器即跳過 |
| ☐ | Playwright（Node.js 套件） | GPT 優先搜尋既有安裝，找不到或不可用才經授權在獨立工具包目錄安裝 |

不必額外安裝 Chromium（已有可用 Chrome／Edge 時）、Python、Blender、Docker、Three.js 或 WebGL。Three.js 已隨工具包附上；WebGL 由瀏覽器提供。只觀看／編輯已交付的網頁模型，不需要 Remote Desktop Commander、Node.js 或 Playwright。

### 選擇自行安裝 Playwright

在解壓後的工具包根目錄開啟 PowerShell，先檢查：

```powershell
node --version
npm.cmd --version
node tests/preflight.cjs
```

預檢程式先搜尋目前專案、既有 npm 全域目錄及 npm `_npx` 快取，也支援 `PLAYWRIGHT_MODULE` 指定既有套件路徑。找到可用的套件與瀏覽器就不需安裝。若確定缺少 Playwright，再執行：

```powershell
npm.cmd install
npm.cmd run preflight
```

如瀏覽器全部不可用，才在使用者授權後執行 `npx.cmd playwright install chromium`，或引導安裝 Chrome／Edge。不得修改 PowerShell 執行政策。參考：[Playwright 官方瀏覽器文件](https://playwright.dev/docs/browsers)。

### 不想看安裝說明？直接呼叫 MCP（部署後）

在 ChatGPT 上傳照片，輸入 `@ThreeJS_ModelingKit 幫我建立這個物件的 3D 模型`。GPT 必須依序：

1. 實際確認 Remote Desktop Commander 外掛與電腦連線；缺少時提供官方安裝、登入和連線步驟，使用者完成授權後重新檢查。
2. 檢查 Node.js、npm、Chrome／Edge 與 Playwright（包括既有專案、npm 快取及全域安裝），不以 `npx --no-install` 單次失敗判定未安裝。
3. 只針對確定缺少或不可用的項目，取得使用者授權後輔助安裝；已有工具直接重用，不要求重裝。對沒有終端權限的情況提供最少必要的手動步驟。
4. 執行 `node tests/preflight.cjs`，驗證實際 Three.js 渲染、像素、截圖和瀏覽器操作；失敗則定位原因、修正並重測。
5. 回報簡潔清單（可用／缺少／需授權），通過後才開始正式建模。

MCP 只提供工作流程與規則，必須由 GPT 實際呼叫使用者已授權的 Remote Desktop Commander；不能自行替使用者安裝 ChatGPT 外掛或繞過授權。完整規則見 `AI_RULES.md` 及 `SKILL.md`。

## GitHub Pages

1. 建立新 repository `ThreeJS_ModelingKit`，解壓本 ZIP，將根目錄的所有檔案（含 `.nojekyll`）上傳至 repo 根目錄。不要上傳個人照片、私密模型或含照片的配置 JSON。
2. Settings → Pages → Deploy from a branch → main → /(root) → Save。
3. 開啟 Pages 提供的網址。無需後端、建置步驟、CDN、API Key 或資料庫。
4. 尚未實際發布到 GitHub Pages；本包為可靜態部署的原始碼。

## 操作

- 點選模型中的部件或右側結構樹，左側橘色外框與 XYZ 軸顯示選取。
- W 移動、E 旋轉、R 縮放；左鍵拖曳背景旋轉視角，右鍵拖曳平移視角，滾輪縮放。前、側、後、俯視按鈕與線框模式。
- 右下角「自動旋轉」開關：相機以約 0.55 rad/s 繞模型旋轉，不修改模型本身或 JSON；再次點擊停止。手動選取、拖曳、切換固定視角或視角重置會停止自動旋轉。
- 右下角「場景素面」開關：切換原有深色網格與椅子範例風格的暖灰純色背景及地面陰影；不改模型材質、相機或線框模式，可與自動旋轉同時使用。兩開關預設關閉，視圖狀態不寫入模型 JSON 或 GLB/GLTF。
- 3D 畫布右側中央「成品展示」：全視窗隱藏頂部、右側參數、底部狀態、XYZ、選取框與照片疊圖，暫時使用素面及實體材質。展示仍可旋轉、縮放、重置視角、多媒體輸出及切換場景；「返回編輯」還原原網格/素面、線框、照片疊圖及選取狀態，保留模型資料與復原歷史。預設為編輯模式。
- 所有數值可輸入、▲▼等差步進、拖曳滑桿及單項還原。位置以父層座標公尺為準，角度為 Euler 度數，尺寸為物件自身軸（群組為縮放倍率）。移動／旋轉支援局部／全域操作軸；非等比縮放固定局部軸，避免引入剪切。
- 顏色選擇器、HEX、透明度、粗糙度、金屬度。部件可改名、隱藏、鎖定直接編輯、新增、複製、刪除；同層多選可群組。鎖定是直接編輯保護，整體參數或上層操作仍可能改變其位置。
- Ctrl+Z / Ctrl+Y（Ctrl+Shift+Z 也可重做）。匯出 JSON 可保存部件配置及已上傳的照片；匯入 JSON 須配合相同模型模組，匯出後再離開頁面。全部還原會重設模型但保留本次參考照片。
- 照片按鈕可選 PNG/JPEG/WebP/GIF 多張照片；上一張、下一張、半透明疊圖。照片只讀入瀏覽器記憶體，沒有網路上傳或持久化儲存，除非使用者自行匯出 JSON 或另存原始照片。
- GLB／GLTF 匯出靜態可見網格、層級、位置/旋轉/縮放、PBR 純色材質；不含照片、網格輔助線、Gizmo、貼圖、動畫、骨骼或多材質。匯出 JSON 供編輯，GLB/GLTF 供其他 3D 工具使用。

## 多媒體輸出

進入「成品展示」→「多媒體輸出」→ 設定格式、背景、解析度、動畫 FPS 和秒數 → 產生並下載。PNG/GIF 支援透明背景；MP4 真正 H.264；影片編碼支援依瀏覽器而異。所有編碼在瀏覽器執行，函式庫本地附帶，無需額外安裝或伺服器。完整規則與驗收請見 [MEDIA_EXPORT.md](MEDIA_EXPORT.md)。

## AI 建模

先執行 `AI_RULES.md` 的環境預檢，再遵循 `MODEL_CONTRACT.md` 修改 `model/model.js`，加入 `reference/` 相對路徑中的實際參考照片。共用 `core/`、`ui/`、`vendor/` 不需重寫。`SKILL.md` 是待後續 MCP/Skill 整合的工作流原稿，不代表已註冊外掛。

## 測試

`node tests/test_core.cjs` 執行真實 Three.js 幾何、Raycaster、狀態與匯出測試，不需 npm 安裝。

完整瀏覽器測試需已授權環境的 Chrome/Chromium 與 Playwright。`npm install` 僅安裝專案內測試依賴（需使用者同意）；Windows PowerShell 請用 `npm.cmd install` 避免 ps1 執行政策問題，不要改系統政策。`npm run preflight`、`npm run test:browser`。可設定 `CHROMIUM` 為既有 Chrome/Edge 執行檔路徑。亦有可選 Python Playwright QA 腳本（非必要）。`node tests/test_preflight_discovery.cjs` 驗證套件搜尋邏輯。沒有 WebGL、實際截圖及參考比對，不能宣稱正式驗收成功。

本版測試證據及限制：`qa/STATUS.md`、`qa/core-report.json`、`qa/logic-only/report.json`。logic-only 截圖不是 3D 渲染證據，僅供介面定位。歷史報告保留。alpha.6 Windows 本機真實 WebGL、多媒體輸出及回歸結果見 qa/STATUS.md 與 qa/media/；正式 GitHub Pages 與照片建模精度未驗證。
