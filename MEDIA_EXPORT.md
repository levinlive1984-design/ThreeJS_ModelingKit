# 多媒體輸出標準（v0.1.0-alpha.7）

## 功能與介面
- 所有以本 MCP 新建的模型網頁及完整交付 ZIP 必須重用固定版本共用核心，保留自動旋轉、場景素面／網格、成品展示／返回編輯，以及成品展示的「多媒體輸出」。
- 進入成品展示後，原截圖按鈕變為多媒體輸出；返回編輯仍保留原本截圖。小卡片支援 PNG（透明／素面／網格）、GIF 360° 旋轉（透明／素面／網格）、MP4（H.264/AVC，無音軌，素面／網格）、WebM（VP8/VP9，無音軌，素面／網格）。
- 支援目前畫布尺寸、720p、1080p、4K；動畫 2–20 秒，15/24/30 FPS，影片另有 60 FPS。GIF 256 色、1-bit 透明，不保留半透明；影片不支援透明背景。預設 720p、8 秒；GIF 建議 15 FPS。高解析度與長時間輸出受裝置記憶體、GPU 及編碼能力限制。
- 以獨立 Three.js WebGL renderer 逐幀渲染，角度為 2π × i / N，N = 秒數 × FPS；動畫從開啟輸出設定時的當前相機角度開始，不需要錄螢幕、不將 UI 或照片疊圖輸出。不改動原相機、模型、材質、選取、JSON 或歷史；取消時釋放 renderer／encoder。
- GIF 使用本地 gifenc 1.0.3（透明保留專屬色索引，逐幀 disposal）；MP4 使用 WebCodecs + mp4-muxer 5.2.2；WebM 使用 WebCodecs + webm-muxer 5.1.4；函式庫與授權隨 vendor/ 交付。瀏覽器不支援 WebCodecs 時僅在 MediaRecorder 確認支援指定編碼及封裝後採即時備援，可能掉幀；不可把 WebM 改名為 MP4。若均不支援，明確顯示錯誤。未內建 FFmpeg.wasm；不要求觀看者安裝 Node、Python、FFmpeg 或其他編碼工具。
- 所有輸出在本機瀏覽器完成，不依賴 CDN、Cloudflare 或遠端資料庫；不傳送使用者模型、圖片、影片。Cloudflare MCP 僅提供公開規則。
- 所有檔案都經過 `core/host.js` 的 `KitHost.save(檔名, blob)` 存檔：一般瀏覽器直接下載；在 Claude 網頁內改用平台的儲存視窗，GLB／GLTF 會包成 ZIP。其他平台可覆寫這個函式，不必改核心。
- 共用檔案：index.html、core/host.js、core/studio.js、core/media-export.js、ui/media-export.css、vendor/gifenc.js、vendor/mp4-muxer.js、vendor/webm-muxer.js 及相應授權。不得漏拷任何相依檔。

## 實際驗收
- 沒有瀏覽器時：`KIT_STAGE=media node tests/cloud/ui-test.cjs` 用真實 WebGL 測 PNG 透明像素、GIF 影格、模型資料不變。MP4／WebM 一定要在真實瀏覽器補測，沒測就在交付說明列出。
- 以下需要真實瀏覽器：
- node tests/media-qa.cjs：以真實 WebGL 和 Playwright 實測下載六種檔案，PNG alpha 像素、GIF 解碼影格數／透明度／旋轉、MP4 avc1/avcC 與實際影片解碼、WebM 解碼、取消、桌機／手機視窗與模型資料不變。
- node tests/media-edge-qa.cjs：測靜態 HTTP、本機原截圖、4K PNG、展示狀態還原、H.264 WebCodecs 與指定編碼的 MediaRecorder 備援。保留 node tests/browser-qa.cjs 與核心測試。
- 實際產生的 PNG/GIF/MP4/WebM 範例、瀏覽器截圖及測試 JSON 應保存於個別交付的 qa/，不得上傳私人模型或照片至共用 GitHub 或 Workers。
- 版本升級後，MCP 下載來源若未指定 KIT_COMMIT（有效 40 位 Git SHA），先核對 repo main ZIP 內 README.md/package.json 必須為目標版本。不同版本或缺漏媒體輸出模組時不可宣稱使用新版；需請使用者先上傳覆蓋檔。公開 GitHub Pages / Cloudflare 實際發布與 MCP 重新連接另行驗證。
