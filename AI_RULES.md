# AI 照片轉 Three.js 參數化模型：強制工作流程

## 00 任務分類與遠端安全（最高優先級）
- 從零依照片建模或大幅重建：Remote Desktop Commander 強制使用，環境預檢通過才開始正式建模。
- 既有模型的參數、顏色、材質、一般程式邏輯修改：可使用 ChatGPT 內部環境；複雜外觀、透視與結構修正優先遠端。無論使用何種環境，須按修改範圍完成實際驗收。
- 每次遠端操作前必讀 `REMOTE_DESKTOP_RULES.md`。其六條規則原文如下，任何開發、安裝或驗收不得例外。

### 02｜強制使用終端指令操作

- 透過終端指令、PowerShell、Node.js、Python 等工具執行工作。
- 優先使用 Chrome Headless 或 Playwright 進行背景瀏覽器測試。
- 禁止控制我的實體滑鼠及鍵盤。
- 禁止搶占視窗焦點或干擾我正在使用的桌面。
- 禁止擅自關閉我正在使用的程式。
- 測試瀏覽器必須使用獨立的使用者設定檔及暫存工作目錄。

- 只可使用本次工作自行啟動的 headless 測試瀏覽器，禁止附接現有使用者瀏覽器、禁止關閉其他程序。若無法隔離執行，停止該遠端操作。

## 01 環境預檢（從零建模／大幅重建強制啟動；不要求使用者先讀 README）
1. 每次收到 @ThreeJS_ModelingKit 請求先判斷任務類型；從零照片建模或大幅重建的第一個工作是環境預檢。不要先編寫正式模型；先列出 Remote Desktop Commander、電腦連線、Node.js/npm、Playwright、Chrome/Edge/Chromium、WebGL、截圖的實際狀態。
2. 實際呼叫目前 GPT 會話可用的 Remote Desktop Commander 裝置列舉與終端工具，確認使用者授權的正確電腦在線。外掛不可用時提供 https://desktopcommander.app/mcp/chatgpt/ ；電腦端未連線時提供 https://desktopcommander.app/help/devices/connect-computer 。使用者完成安裝、登入及授權後重新檢測；不得假稱 MCP 能直接檢查或安裝其他外掛。
3. 在獨立工作目錄檢查 `node --version`、`npm.cmd --version`（非 Windows 用 npm）。優先重用現有 Chrome/Edge/Chromium；Playwright 檢查目前及相關既有專案 node_modules、npm 全域、npm `_npx` 快取與可指定的 `PLAYWRIGHT_MODULE`。單一命令 `npx --no-install playwright --version` 失敗不代表未安裝；不得直接要求重裝。以真實 require、版本及瀏覽器啟動結果判斷。
4. 缺少工具時先回報具體缺項並取得安裝授權：Node.js 使用 https://nodejs.org/en/download/ 的 LTS（附 npm）；Chrome https://www.google.com/chrome/ 或 Edge https://www.microsoft.com/edge 。可在終端權限與使用者授權允許時協助安裝，否則提供官方步驟。Playwright 只在獨立專案目錄執行 `npm.cmd install`（非 Windows `npm install`）；已有可用 Chrome/Edge 不另下載 Chromium。沒有可用瀏覽器時才經授權執行 `npx.cmd playwright install chromium` 或官方安裝。不得全域安裝、變更系統政策、控制實體滑鼠鍵盤或占用桌面。
5. 先執行 `node tests/preflight.cjs`（或 npm.cmd run preflight），驗證真實 Three.js/WebGL 三角形、像素、瀏覽器點擊、元素矩形與 PNG 截圖。使用獨立 headless browser context。若失敗，區分套件載入、瀏覽器啟動、WebGL 與截圖問題；先嘗試可用的其他既有路線，再提出缺項或授權要求。
6. 預檢後給使用者一份簡潔清單：已可用／缺少／需授權及補救方式，不要求使用者自行排查。補齊後重新執行預檢，通過才開始正式建模。無法取得必要授權或環境時，可完成規劃，但不得冒充正式建模驗收成功。
7. 此流程必須由後續 Cloudflare MCP 的工具回傳與 Skill 指示共同觸發。Workers 只提供規則，不能直接探測使用者電腦或其他外掛；不得將使用者照片、模型或電腦環境資訊寫入共用儲存服務。

## 02 建模
- 所有新建模型必須保留自動旋轉、場景素面／網格、成品展示／返回編輯及多媒體輸出四項功能，重用共用 index.html、core/、ui/、vendor/。
- 讀取所有照片、圈選及尺寸；列出部件、可調參數、基準值與不可確認區域。單張照片僅支持可見結構的估算，不能聲稱真實 1:1。
- 優先保留共用核心與成功原版。按 `MODEL_CONTRACT.md` 建立真正的 Three.js 幾何，使用唯一 ID、各自 XYZ 位置/角度/尺寸、獨立材質、自訂參數。參考照片不作為幾何替代。
- 重用共用工具的「自動旋轉」及「場景素面」獨立開關，除非當次明確要求，預設仍保留網格及停止旋轉；切換只影響展示，不改模型資料或匯出格式。
- 保留右側「成品展示／返回編輯」模式，展示時只暫時隱藏編輯介面、線框、選取輔助及疊圖；不改模型、JSON 或復原歷史。返回編輯還原先前展示設定。
- 先建粗骨架，以指定視角對照形狀和比例，再細化部件。使用批次終端腳本，不占用使用者桌面。僅調整要求範圍，保留其他正常功能。

- 成品展示須使用共用多媒體輸出模組：詳見 MEDIA_EXPORT.md。不可省略本地 vendor 編碼庫、透明 PNG/GIF、H.264 MP4、WebM 或用螢幕錄影假裝逐幀輸出。

## 03 驗收（不准以語法或 mock 冒充）
- Chrome Headless／Playwright 實際開頁，確認 WebGL draw calls / triangles > 0，逐項操作 XYZ 三軸、滑桿/數字/步進同步、顏色材質、選取、群組、JSON 及 GLB/GLTF。
- 以與參考照片一致的視角、構圖及比例截圖，量測特徵點、輪廓、比例與位置；記錄偏差，自行修正，再重測。若視角／尺寸缺失，標示誤差及不可驗證項，不宣稱 1:1。
- 實測自動旋轉啟停、手動操作及固定視角停止、網格／素面切換及兩開關並用；檢查素面地面陰影、原模型材質及 JSON 不變。
- 測桌機與手機視窗、無外層捲軸、參數區可操作；測原有功能回歸。視覺不合格須重新調整。

- 多媒體輸出必須實際執行 node tests/media-qa.cjs 與 node tests/media-edge-qa.cjs，檢查下載檔案的透明像素、GIF 影格、影片真實編碼和解碼，以及原模型不變。

## 04 ZIP 交付及安全
- 新建模型完整 ZIP 必須包含 MEDIA_EXPORT.md 與全部本地編碼庫；交付前驗證四項標準功能。
- 全部指定驗收通過才更新正式版本；未通過則只交付明確標示的預覽或診斷成果。包含完整專案、使用者參考照片、模型程式、設定 JSON、真實渲染截圖、測試報告及 ZIP 完整性證據。
- 有權限時保存於使用者指定 Downloads 目錄；不能傳輸時提供下載附件並說明未寫入遠端。
- GitHub 只存放通用工具包。Cloudflare Workers 未來只作無狀態 MCP；不使用 R2、KV、D1、Containers、Workers AI 或付費 AI API。不傳送使用者照片至共用 repo 或 Workers，也不要求使用者提供金鑰到聊天。照片及私人模型只隨個別交付 ZIP 保存。
