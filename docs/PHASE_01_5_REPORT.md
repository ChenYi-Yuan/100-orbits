# 百軌 100 Orbits｜Phase 01.5 公開部署紀錄

- 版本：v1.0.0。
- 目標 repository：[chenyi-yuan/100-orbits](https://github.com/chenyi-yuan/100-orbits)。
- 預定公開網址：[百軌 100 Orbits](https://chenyi-yuan.github.io/100-orbits/)。
- 發布範圍：百軌原始碼、設定、測試與專案文件。其他獨立專案、課程文件、依賴和建置輸出排除。
- 發布前須確認公開授權及 GitHub 帳號。Repo 建立後將 Pages 的來源設定為 GitHub Actions，並用 Deploy to GitHub Pages 流程發布。
- 正式驗收須在公開站驗證樣式、操作、學分、存檔、星圖和 PNG 下載，並確認作品集網址仍可正常開啟。

## 發布前查核

| 項目 | 結果 |
| --- | --- |
| 目標 repo 的未登入 API 查詢 | HTTP 404。無法排除私人 repo，登入後需再查 |
| 預定 Pages 網址 | HTTP 404，公開站目前不可用 |
| 個人作品集 | HTTP 200，未修改其 repo 或 Pages 設定 |
| 本機 Git | TNDA 已初始化為獨立 repo，使用 main，尚未設定 origin |
| 公開檔案 | 白名單共 20 檔，檢查常見密鑰格式與本機絕對路徑 |
| npm ci / npm test | 乾淨安裝成功，4 項測試通過 |
| npm run build | TypeScript 與 Vite 通過，dist/index.html 的 JS、CSS 為相對路徑且檔案存在 |
| GitHub CLI | 未安裝或未加入 PATH，無法確認登入 |
| GitHub Actions、公開互動與無痕測試 | 待確認公開授權、取得 GitHub 登入並部署 |

## 公開授權後查核

- 已取得公開發布授權。GitHub 公開 API 回報目標 repo 存在、公開、預設分支為 main，目前沒有分支、提交內容或 Actions 執行紀錄。
- 百軌預定網址回傳 HTTP 404，個人作品集回傳 HTTP 200。
- GitHub CLI 已可執行，但在執行部署的 Windows 帳戶下回報尚未登入。確認登入帳號前，推送與 Pages 設定仍待執行。

## 首次部署與公開驗收

- 已驗證 GitHub CLI 登入與 API 帳號均為 ChenYi-Yuan。發布前確認遠端無分支，本機 main 以非強制方式推送。
- Pages 已設定使用 GitHub Actions。[首次部署](https://github.com/ChenYi-Yuan/100-orbits/actions/runs/46702443833) 的 build 與 deploy 均成功，產品提交為 `f3aaabb18fe9cd1ce004477b390c275b213ea35b`。
- [正式站](https://chenyi-yuan.github.io/100-orbits/) 回傳 HTTP 200。以全新的未登入 Chrome 瀏覽器環境驗證首頁、JS／CSS、八學期範本、解鎖、預選、實得學分、重新整理恢復進度、星圖配色與 1600 × 1000 PNG 下載。
- 390 × 844 視窗通過空白星圖、新增課程和開啟海報。整個流程無須登入或 API Key。
- Chrome 自動請求帳號站根目錄的 favicon.ico，收到 404。百軌資源與操作正常。[個人作品集](https://chenyi-yuan.github.io/my-portfolio/) 維持 HTTP 200。
- 驗收判定為 PASS。產品程式與版本維持 v1.0.0，Phase 02 尚未開始。
