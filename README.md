# 百軌 100 Orbits

「扣掉共同必修與通識 28 學分後，剩下的 100 學分決定你是誰。」百軌把大學專業課程轉成可互動的知識星圖，讓學生用技能樹理解擋修、學分缺口與自己的修課軌跡。

## 功能亮點

- 四套內建系所星圖與八學期畫布。100 學分是專業修課規劃目標。機械工程系範本原始資料合計 102 學分。
- DAG 擋修狀態機：完成先修自動解鎖，取消基礎課會回鎖後續節點。
- 零成本匯入：Regex 文字快篩與 AI JSON 指令轉換。
- Builder Mode：新增課程、雙擊改名或刪除、視覺化建立擋修連線、防止循環依賴。
- 專屬知識星圖：Canvas 生成個人星座海報，支援三種配色與 PNG 下載。

## 自訂背景音樂

在 `src/App.tsx` 的 `CUSTOM_BGM_URL` 填入本地或部署後的 MP3 路徑，例如：

```ts
const CUSTOM_BGM_URL = 'bgm.mp3';
```

將自製音檔放在 `public/bgm.mp3`。頂部「星際 BGM」可播放或暫停，留白時使用靜音背景。節點短音效由 Web Audio API 合成。

## 本地啟動

```bash
npm ci
npm run dev
```

## 生產打包

```bash
npm test
npm run build
npm run preview
```

開發與 CI 使用 Node.js 22 和 npm。React、TypeScript、Vite 與 Tailwind CSS 組成前端，Canvas 繪製星圖並匯出 PNG。網站核心免帳號、免後端、免 API Key。AI 轉換指令可自行交給外部工具，網站只在瀏覽器內驗證貼回的 JSON。

## 資料保存

課程、進度和課綱標題保存在當前網站的 LocalStorage。重新開啟可選「繼續目前星圖」。可下載 JSON 備份或貼回匯入，也可分享將課表包含在網址片段內的連結。跨裝置請使用 JSON 或分享網址。清除瀏覽器資料前請先備份。

## GitHub Pages

- 預定網站：[百軌 100 Orbits](https://chenyi-yuan.github.io/100-orbits/)
- 目標 repository：[chenyi-yuan/100-orbits](https://github.com/chenyi-yuan/100-orbits)
- 開站後，直接在瀏覽器選「查看範本」或「開始創造」。存檔保留在同一個瀏覽器，可用 JSON 備份。

1. 在目標 repository 的 **Settings → Pages → Source** 選擇 **GitHub Actions**。
2. 將原始碼與 `package-lock.json` 納入 repository 後推送至其預設分支，或在 Actions 手動執行 **Deploy to GitHub Pages**。
3. 成功後以 workflow 的部署網址為準。一般專案站網址為 `https://<owner>.github.io/<repo>/`。相對資源路徑支援 repository 子路徑。

參考 [GitHub Pages 工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) 與 [Vite 靜態部署](https://vite.dev/guide/static-deploy)。

## 已知限制

- 課程清單及機械系學分需比對官方課綱。100 學分是規劃目標，請以校方實際畢業規則為準。
- 海報密集處仍可能出現長標籤交疊，規劃於星圖 2.0 改善。
- 尚無 ESLint 設定。開發紀錄請參閱 [Phase 01 報告](docs/PHASE_01_REPORT.md) 與 [競賽路線圖](docs/COMPETITION_ROADMAP.md)。
