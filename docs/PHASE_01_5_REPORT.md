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

## 下一個發布步驟

確認發布授權後，用已登入的 GitHub 帳號再次檢查目標 repo 和遠端內容。若目標不存在，建立獨立公開 repo，設定 Pages 使用 GitHub Actions，推送本機 main 並檢查 build 與 deploy 結果。待 Pages 公開網址可用後，再完成公開站與作品集驗證。
