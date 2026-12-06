# 百軌 100 Orbits｜v2.0.0-beta.3 Public Beta

**PASS · FEATURE FREEZE · PUBLIC BETA TESTING**

公開測試版為 Golden Frequencies，最新穩定 Release 為 v1.1.0。既有程式與產品功能進入凍結。真人使用、聲音及視覺設計驗收由開發者與社群後續提供。

- [公開測試網站](https://chenyi-yuan.github.io/100-orbits/)
- [線上離線版下載](https://chenyi-yuan.github.io/100-orbits/downloads/100-Orbits.html)
- [使用者回饋紀錄](USER_FEEDBACK.md)
- [未來多媒體規劃](MULTIMEDIA_ROADMAP.md)

## GitHub Pages 與公開網站

- `main` 以 fast-forward 前進至 `61d5a49daf93bf7ba0011c78fa521b83a8d2ec7c`，同一提交對應 `v2.0.0-beta.3` annotated tag。此提交以 `4629ff7afcde69eee2f5e13763c142a407c4436b` 為 Golden Frequencies 基準，加入公開測試識別及凍結文件。
- [Deploy to GitHub Pages](https://github.com/ChenYi-Yuan/100-orbits/actions/runs/47680759435) 的 Build 與 Deploy 均成功。[候選分支驗證](https://github.com/ChenYi-Yuan/100-orbits/actions/runs/47680222116) 同樣通過。
- 公開首頁與離線下載均回應 HTTP 200。首頁在未登入的新 Chrome 環境顯示 `v2.0.0-beta.3` 與「Public Beta｜公開測試版」。[GitHub Issues](https://github.com/ChenYi-Yuan/100-orbits/issues) 可開啟，獨立[作品集](https://chenyi-yuan.github.io/my-portfolio/)在部署前後皆回應 HTTP 200。
- 以 Chrome 與 HTTP 客戶端各自下載的公開 HTML，與 CI artifact 及 GitHub beta.3 附件使用同一 SHA-256。獨立 Windows 重建為 360,001 bytes，與 CI 只差 13 個 CR 換行字元。公開網站與預發行附件採用同一次 CI 建置的原始位元組。

## 預發行封存

| 版本與完整來源提交 | 離線 HTML | 大小 | SHA-256 |
| --- | --- | ---: | --- |
| [v2.0.0-beta.1 Golden Atlas](https://github.com/ChenYi-Yuan/100-orbits/releases/tag/v2.0.0-beta.1) · `30743a71b36f671b05f2ec337e51e50d512ad15f` | [下載](https://github.com/ChenYi-Yuan/100-orbits/releases/download/v2.0.0-beta.1/100-Orbits-v2.0.0-beta.1.html) | 321,379 bytes | `38bb2fcc3c39c67745051e50270f72f19389ceeb92387a1b48e152c5a54de68b` |
| [v2.0.0-beta.2 Golden Universe](https://github.com/ChenYi-Yuan/100-orbits/releases/tag/v2.0.0-beta.2) · `16152b643fa455fa8747d6ccd2271f1e985f09d5` | [下載](https://github.com/ChenYi-Yuan/100-orbits/releases/download/v2.0.0-beta.2/100-Orbits-v2.0.0-beta.2.html) | 340,682 bytes | `3f89032e38950a41599725623aa67dabf7056597fc841f2ab00892a2b5606de2` |
| [v2.0.0-beta.3 Golden Frequencies](https://github.com/ChenYi-Yuan/100-orbits/releases/tag/v2.0.0-beta.3) · `61d5a49daf93bf7ba0011c78fa521b83a8d2ec7c` | [下載](https://github.com/ChenYi-Yuan/100-orbits/releases/download/v2.0.0-beta.3/100-Orbits-v2.0.0-beta.3.html) | 359,988 bytes | `b2d9015c0984b5e743e66f6f8eff1a45b40304fb6c77ea09221cb2f9bb5247e8` |

## 驗收與已知限制

- beta.1 自動化測試 15/15、beta.2 19/19，皆由獨立原始碼快照重建離線檔。beta.3 的 `npm ci`、22/22 測試、一般／離線／發布建置均通過。
- 部署前驗證舊 102 學分課綱、批次匯入、先修解鎖與回鎖、未來路徑、編輯與復原、Golden Atlas 三種密度、三首配樂和離線體驗。
- 公開 Chrome 驗證首頁動畫、四套各 100 學分的課綱、課程點亮、查看更多、儀表板、組合分類篩選、16:10 的 1600 × 1000 PNG、音樂的手勢啟動與三場景切換、全域靜音、JSON 往返與重新整理後續用。手機尺寸確認能操作課程與關閉詳情。公開操作無須登入或提供 API Key。
- 模擬既有使用者儲存 42 門、102 學分的舊機械系課綱，保留 2 學分已修進度、112 學分自訂目標與原始 LocalStorage。取消取代後資料仍相同，亦可匯出備份。公開下載的 beta.3 在真正斷網 Chrome 的 `file://` 可啟動音樂。
- 視覺與聲音品質仍待開發者確認，手機驗收使用 Chrome 尺寸模擬。列入回饋紀錄的項目只接受實際使用者回饋。

本報告的驗收結果補登在 `develop/v2`。Pages 與 release tag 保持同一發布提交。
