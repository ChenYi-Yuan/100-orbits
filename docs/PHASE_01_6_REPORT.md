# 百軌 100 Orbits｜Phase 01.6 本機離線版驗收報告

## 建置與發布

- 基準為 `697263279081640f8431fbd6c69891766d1a9445`，本機分支為 `feat/offline-build`，版本維持 v1.0.0。
- 線上與離線共用 App、課程資料與匯入匯出邏輯。現有 Vite 6 打包，Node 腳本把單一 JS/CSS 內嵌至 `dist-offline/100-Orbits.html`，不增加產品相依套件。
- `npm run build` 仍產生可獨立運作的線上版本。`npm run build:release` 先建置離線版，後建置線上版及複製下載檔至 `dist/downloads/100-Orbits.html`。
- Pages workflow 仍執行 npm ci、npm test、TypeScript 檢查與正式建置，完整發布產物包含線上入口及單檔下載。待核准合併後才會觸發正式部署。
- 頁籤使用內嵌 SVG 圖示。上次 Actions 記錄指出四類 action 仍使用 Node 20。已採用 Vite 官方 Pages 指南的固定版本更新這四類 action。建置應用仍使用 Node 22，遠端 Workflow 尚未執行。

## 離線使用與資料

雙擊 `100-Orbits.html` 即可使用。線上與離線各自保管瀏覽器存檔。跨版本移轉請匯出 JSON，再貼入另一版的 JSON 匯入頁籤。移轉包含課綱名稱、課程、先修、已修及預選狀態。

離線版提示備份 JSON，隱藏本機網址分享及下載入口。瀏覽器的 `file://` 儲存政策不一，檔案搬移後請以 JSON 恢復資料。外部 AI 和音樂不列入離線保證。

參考 [Vite 靜態部署指南](https://vite.dev/guide/static-deploy) 及 [GitHub 的 Node 20 Actions 淘汰公告](https://github.blog/changelog/2025-09-19-deprecation-of-node-20-on-github-actions-runners/)。

## 重跑 Windows 瀏覽器驗收

安裝 Chrome 與 Edge，再在完整發布建置後執行下列指令。Playwright Core 僅裝進被忽略的 QA 子資料夾。

```powershell
npm install --prefix node_modules/.phase016 playwright-core
node tests/phase-01-6-browser.mjs
```

## 本機建置結果

乾淨安裝、4 項既有測試、線上建置、離線建置和完整發布建置均通過。離線 HTML 為 273,900 bytes。公開網址沿用 Phase 01.5，Phase 01.6 產物尚未部署。

| 驗收 | 結果 |
| --- | --- |
| 完整發布預覽 | Chrome 在模擬 Pages 子路徑載入，首頁下載位元與本機單檔相同 |
| 離線本機操作 | Chrome 以真實 file://、停用瀏覽器網路操作；四套範本、學分與預選、星圖配色、1600 × 1000 PNG 通過 |
| 檔案搬移與儲存受限 | Chrome、Edge 開啟另一資料夾的單檔。封鎖 LocalStorage 時仍可新增、改名、刪除、建立與撤銷先修、防循環、匯出 JSON |
| 保存 | Chrome 同一檔案與使用者設定檔通過重新整理與關閉重開 |
| 雙向移轉 | 線上 → 離線 → 線上，實際 JSON 逐項比對通過 |
| 網路及錯誤 | 離線流程未發出 HTTP(S) 請求，驗收無阻礙操作的錯誤 |
| 音效 | 保留現有 Web Audio；未以聽感驗證 |

本機驗收 PASS；已備妥合併及部署，待核准。新 Actions 與正式下載網址須在發布後重新驗證。
