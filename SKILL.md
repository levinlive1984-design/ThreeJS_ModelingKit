---
name: threejs-modelingkit
description: 依參考照片建立可編輯的 Three.js 3D 模型網頁。使用共用工具包、分四關建模並用數字比對照片的大小、比例、顏色，最後交付完整 ZIP。適用任何物件（傢俱、機械、車輛、器皿、建築、公仔化的有機造型）。
---

1. 先分類任務。新模型或大幅重建走完整四關；修改既有模型只動要求的範圍。
2. 取得工具包，讀 AI_RULES.md、MODEL_CONTRACT.md、MODELING_GUIDE.md、PHOTO_CHECK.md。先看最接近的 examples/。
3. 在你自己最順手、已有權限的環境工作（雲端、沙箱或使用者授權的電腦）。只有操作使用者電腦時才需要讀並遵守 REMOTE_DESKTOP_RULES.md。
4. 只寫 model/model.js；內建零件做不到時，用該模型自己的 KitGeometryFactories / KitMaterialFactories。不改 core/。
5. 寫 qa/photo-spec.json，照順序執行 node tools/gate.cjs check、看比對圖、accept：粗胚 → 結構 → 造型 → 材質。沒過就只修那一關。
6. 執行 tests/ 的測試；沒有瀏覽器時用 tests/cloud/。依 MEDIA_EXPORT.md 確認多媒體輸出。
7. node tools/gate.cjs report，打包完整 ZIP，說明哪些是推測、哪些還要在真實瀏覽器確認。沒測的不可寫成通過。
8. 使用者的照片與模型不可上傳到共用 GitHub 或 Cloudflare。
