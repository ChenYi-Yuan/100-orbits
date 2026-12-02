# 百軌 100 Orbits｜Phase 02 開發報告

## 版本基準

- [v1.0.0 Original MVP](https://github.com/ChenYi-Yuan/100-orbits/releases/tag/v1.0.0)：正式部署基準 `697263279081640f8431fbd6c69891766d1a9445`，只封存當時原始碼。
- [v1.1.0 Online & Offline Edition](https://github.com/ChenYi-Yuan/100-orbits/releases/tag/v1.1.0)：`369ec24b51c52270aee5fdb45f037232bbc16ff7`，[正式部署](https://github.com/ChenYi-Yuan/100-orbits/actions/runs/46957628145)成功。正式下載以線上檔案實跑 Chrome／Edge 驗收，與本機只差 Windows／Linux 的檔尾換行。
- alpha.1 從穩定版本開出 `develop/v2`。此分支的驗證工作流程只有讀取權限，原有部署只允許預設分支的 build job。

## 新手流程健檢

舊版瀏覽器流程實測包含首頁進入範本、頂部切換四套範本、已修與預選、JSON 移轉與海報。檢查介面也發現舊的文字快篩只有筆數，缺少逐列學分與分類預覽。空白畫布需要自行找到新增按鈕，匯入入口需要先進畫布。這些是實作觀察，尚未測量真實使用者完成時間或理解程度。

| 任務 | 舊流程 | alpha.1 |
| --- | --- | --- |
| 選一套示範 | 進畫布 → 在頂列選系所 | 首頁展開 → 挑系所 |
| 以文字帶入課程 | 先進畫布 → 打開 Modal → 貼文字 → 依筆數送出 | 首頁開匯入 → 貼文字 → 預覽／修正 → 確認 |
| 空白課綱 | 開始創造 → 找新增按鈕 | 從空白開始 → 依空白提示新增或批次匯入 |
| 保留進度 | 繼續入口與 JSON 備份 | 保留兩者，取代前需確認 |

批次輸入包含課名、學分與分類，學期可由標題設定，課綱名稱選填。批次解析不推測先修。JSON 可還原先修及修課狀態。操作引導可跳過及重開，儲存受限仍可操作。

## 已知限制

示範課綱並非官方畢業審查。未進行真人使用者研究。PDF、OCR、外部 AI 服務與 Phase 03 工作均未列入本階段。

## 實際驗收

- `npm ci`、7 項自動化測試、`npm run build` 與完整發布建置均成功。完整發布建置實際執行 `npm run build:offline` 並複製單檔。
- Chrome 使用四個新的瀏覽器環境。1440 × 900、1280 × 720、768 × 1024 在模擬 Pages 子路徑測試。390 × 844 為真實 `file://`，停用網路且未發出 HTTP 請求。
- 四種尺寸皆通過挑選示範、點亮課程、操作引導、海報與 PNG、重新整理續用、批次預覽與修正、拒絕覆蓋、確認匯入、JSON 下載與貼回、空白建立及先修變更。
- 自動化檢查包含中英文逗號、多學期、錯誤列、唯一 ID、新舊 JSON 與 DAG。

可重跑本機瀏覽器驗收：

```powershell
npm install --prefix node_modules/.phase016 playwright-core
npm run build:release
node tests/phase-02-browser.mjs
```
