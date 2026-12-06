# 百軌 100 Orbits

**FEATURE FREEZE · PUBLIC BETA TESTING**

GitHub Pages 的公開測試版為 **v2.0.0-beta.3｜Golden Frequencies**。可直接使用 [公開測試網站](https://chenyi-yuan.github.io/100-orbits/) 或下載 [單檔離線版](https://chenyi-yuan.github.io/100-orbits/downloads/100-Orbits.html)。最新穩定 Release 仍為 **v1.1.0｜Online & Offline Edition**。各版本見 [GitHub Releases](https://github.com/ChenYi-Yuan/100-orbits/releases)。

歡迎分享使用情境或改善建議。請從 [GitHub Issues](https://github.com/ChenYi-Yuan/100-orbits/issues) 提出回饋，課表、成績或個人資料請只留在自己的瀏覽器。開發狀態與回饋紀錄見 [公開測試報告](docs/PUBLIC_BETA_REPORT.md) 與 [使用者回饋](docs/USER_FEEDBACK.md)。

## 第二版新手入口

- **開始我的星空旅程**提供「帶入我的課表」與「從空白開始」。有存檔時，首頁優先顯示「繼續我的星空旅程」，也可建立新星圖。
- **探索示範星圖**可直接選擇四套範本。原有星圖在確認後才會被取代，可提前匯出 JSON 備份。
- **帶入我的課表**時，先寫「大一上」等學期標題，再逐行貼上「課名,學分,修課性質,學習軌道」。舊三欄格式也可用，兩個維度可在預覽階段修改。

「扣掉共同必修與通識 28 學分後，剩下的 100 學分決定你是誰。」百軌把大學專業課程轉成可互動的知識星圖，讓學生用技能樹理解擋修、學分缺口與自己的修課軌跡。

## 功能亮點

- 四套內建「百軌 100 學分示範課綱」，各有 100 學分的實際課程節點，以八學期畫布呈現。自訂課綱可另設規劃目標。
- 學習軌道分為核心基礎、專業深化、跨域探索和待分類，可與必修、選修、未指定共同篩選。軌道是百軌的規劃建議，學分分母來自實際課程。
- DAG 擋修狀態機：完成先修自動解鎖，取消基礎課會回鎖後續節點。
- 零成本匯入：Regex 文字快篩與 AI JSON 指令轉換。
- Builder Mode：新增課程，從卡內「查看更多」進入詳情，再用「編輯課程」改名或刪除。點兩門課可設定先修，「更多工具」可復原上一筆。
- Orbit Navigator：調整規劃目標，分開累計實得與預選，查看八學期分析及上下游先修。未來路徑試算不修改進度。
- 專屬知識星圖：Golden Atlas 以深藍和香檳金呈現四年軌道，支援三種資訊密度與四種配色。海報和課程索引附頁皆可個別下載為 1600 × 1000 PNG。

## 星空音樂與操作音效

首頁、工作區和星圖皆有「聲音」入口。開啟後按「播放音樂」即可依畫面聆聽初始星光、沿著軌道及屬於我的宇宙。手動選曲會關閉自動場景配樂，可隨時切回。配樂和互動音效各有音量控制，也可全域靜音。

首次開啟與重新整理都需手勢啟動。音量、曲目、靜音等偏好與課程資料分開保存。三首配樂由 Web Audio 即時生成，可完全離線播放。可從播放器展開「試聽互動音效」並逐項試聽。正式瀏覽器以內建音序合成，試聽 WAV 僅供本機審查。

### 選用自訂線上音樂

在 `src/App.tsx` 的 `CUSTOM_BGM_URL` 填入本地或部署後的 MP3 路徑，例如：

```ts
const CUSTOM_BGM_URL = 'bgm.mp3';
```

將自製或已取得授權的音檔放在 `public/bgm.mp3`，重新建置後，線上播放器的曲目會出現「自訂音樂」。單檔離線版使用內建生成式配樂和短音效。

## 本地啟動

```bash
npm ci
npm run dev
```

## 生產打包

```bash
npm test
npm run build
npm run build:offline
npm run build:release
npm run preview
```

開發與 CI 使用 Node.js 22 和 npm。React、TypeScript、Vite 與 Tailwind CSS 組成前端，Canvas 繪製星圖並匯出 PNG。網站核心免帳號、免後端、免 API Key。AI 轉換指令可自行交給外部工具，網站只在瀏覽器內驗證貼回的 JSON。

## 離線版

- `npm run build` 只建置線上版到 `dist/`。
- `npm run build:offline` 產出 `dist-offline/100-Orbits.html`。在 Windows 也可執行 `build-offline.bat` 重新產生。
- `npm run build:release` 產出完整 Pages 版本，將離線 HTML 放入 `dist/downloads/`。Pages workflow 使用這條指令。
- 公開測試網站首頁可點「下載離線版」取得 beta.3 單檔。雙擊下載的 HTML 即可使用，無須安裝套件或啟動伺服器。本機可先執行完整發布建置，再用 `npm run preview` 驗證下載。
- 線上與離線的存檔分開。從「更多工具 → JSON」匯出，再由「匯入課表 → 進階：JSON 匯入」貼入整份內容，即可移轉課綱名稱、課程、先修與修課狀態。
- `file://` 存檔行為因瀏覽器而異。搬移 HTML 前請匯出 JSON 備份。外部 AI 轉換、自訂線上音樂及網址分享需要線上環境。

## 資料保存

課程、進度、課綱標題和規劃目標保存在當前網站的 LocalStorage。重新開啟可選「繼續目前星圖」。可下載 JSON 備份或貼回匯入，也可分享將課表包含在網址片段內的連結。舊版未保存目標時，alpha.2 以 100 學分開始。v1.1.0 可讀取 alpha.2 課程，但再匯出會遺失規劃目標。復原與未來路徑預覽隨重新整理清除。

海報設定也保存在目前瀏覽器。可從「海報設定」還原預設值。自訂標題、署名與學習宣言會寫入下載的 PNG，課綱 JSON 和分享網址只包含原有的課綱資料。

`learningTrack` 與 `requirement` 是可選課程欄位，舊 `category` 照常保留。無新欄位時，軌道顯示待分類，舊必修與專業選修分別顯示對應性質，舊「跨域與實務」顯示未指定。讀取舊存檔時不必遷移。舊版百軌讀取 beta.2 JSON 後重新匯出時，只會保存其支援的舊欄位。

## GitHub Pages

- 正式網站：[百軌 100 Orbits](https://chenyi-yuan.github.io/100-orbits/)
- 原始碼：[ChenYi-Yuan/100-orbits](https://github.com/ChenYi-Yuan/100-orbits)
- 開站後，直接在瀏覽器選「查看範本」或「開始創造」。存檔保留在同一個瀏覽器，可用 JSON 備份。

1. 在目標 repository 的 **Settings → Pages → Source** 選擇 **GitHub Actions**。
2. 將原始碼與 `package-lock.json` 納入 repository 後推送至其預設分支，或在 Actions 手動執行 **Deploy to GitHub Pages**。
3. 成功後以 workflow 的部署網址為準。一般專案站網址為 `https://<owner>.github.io/<repo>/`。相對資源路徑支援 repository 子路徑。

參考 [GitHub Pages 工作流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) 與 [Vite 靜態部署](https://vite.dev/guide/static-deploy)。

## 已知限制

- 內建課綱供操作示範。實際畢業資格、課程學分與先修規定以校方公告為準。
- 密集星圖的課程索引分頁輸出，每頁各下載一張 PNG。Canvas 字型隨系統可用字型而異。
- 尚無 ESLint 設定。開發紀錄請參閱 [Phase 01 報告](docs/PHASE_01_REPORT.md) 與 [競賽路線圖](docs/COMPETITION_ROADMAP.md)。
