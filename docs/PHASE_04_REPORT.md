# 百軌 100 Orbits｜v2.0.0-beta.1 Golden Atlas

## Phase 04-B 驗收報告

功能驗收 **PASS**。視覺驗收 **等待開發者確認**。本機產物可直接開啟審查。

## 設計與版面

深海軍藍與香檳金建立主視覺。左側呈現海報標題、課綱與已修畢／規劃目標，預選獨立列示。右側保留四年軌道與星點，底部留給標語、品牌和選填日期。輸出固定為 1600 × 1000 PNG。

| 模式 | 海報內容 |
| --- | --- |
| 極簡收藏（預設） | 保留全部已修與預選星點與實際先修連線，最多選六個代表標籤，優先涵蓋各個有星點的年級，再按關聯數、修課狀態與穩定順序選取。 |
| 標準星圖 | 顯示課名與實心／空心圖例。無法安全放入的名稱移至編號索引。 |
| 完整資訊 | 提供課名、學期、學分、狀態及先修編號。超過十門時用編號對照分頁索引。 |

0 門課有空白狀態。1–2 顆星時縮小軌道，3–10 顆使用中等尺度，較多節點則展開並依年級分散。同一組資料保持固定順序和角度。星點實心代表已修畢，空心代表預選。課程之間的連線取自實際先修，標籤的短引導線只連接星點與對應文字。

Canvas 透過 `measureText` 測量文字，多方向測試可用位置，避開其他星點和標籤並限制在星空區。長中文與英文在索引換行。較極端的單一年級密度仍受畫布解析度限制。索引可保存文字內容，系統字型可能影響排版。

## 個人化、操作與離線

可編輯海報標題、署名和學習宣言。四種配色、資訊密度及日期開關保存在本機，支援還原預設。個人化設定獨立於課綱 JSON。誕生動畫約 1.85 秒，可跳過，減少動態偏好直接顯示穩定畫面。PNG 從獨立 Canvas 繪製最終狀態，動畫期間可下載。附頁使用頁面選單個別下載。

## 驗收紀錄

- `npm test` 15/15 通過，包含原有 12 項與 3 項星圖測試。新增測試覆蓋確定性、實際先修、標籤避碰與安全區、索引覆蓋及中英文換行。
- `npm run build`、`npm run build:offline`、`npm run build:release` 通過。
- Phase 02 與 Phase 03 瀏覽器回歸通過。四套示範範本仍各為 100 學分，機械系 41 門及舊 102 學分 JSON 相容性通過。
- Chrome 實際產出空畫布、2／10／20 門、四套完整範本、64 門密集星圖、長中文及英文課名、混合修課狀態與個人化海報。測試使用隔離的瀏覽器儲存區。
- 在 390 × 844 以真正 `file://` 及斷網環境生成與下載 PNG。動畫中下載與跳過後下載的 PNG 位元相同，測試未發出 HTTP(S) 請求。

## 本機成果

圖片保存於 `artifacts/phase-04/`，均由產品實際輸出或瀏覽器截取。

| 類型 | 檔案 |
| --- | --- |
| 原版兩門課 | `before/legacy-02.png` |
| 極簡、少量課程 | `after/golden-00.png`、`golden-02.png`、`golden-10.png`、`golden-20.png` |
| 四套完整示範、標準星圖 | `after/golden-cs-all.png`、`golden-design-all.png`、`golden-scm-all.png`、`golden-mech-all.png` |
| 完整資訊 | `after/golden-cs-full.png` 與 `golden-cs-full-index-1.png` 至 `golden-cs-full-index-3.png` |
| 64 門、已修及預選混合 | `after/golden-dense-64.png` 與 `golden-dense-64-index-1.png` 至 `golden-dense-64-index-4.png` |
| 中英文長課名 | `after/golden-long-names.png`、`golden-long-names-index-1.png` |
| 個人化與手機 | `after/aurora-personalized.png`、`mobile-preview.png`、`mobile-settings.png`、`golden-offline-two.png` |

離線入口為 `dist-offline/100-Orbits.html`。Phase 04-A 提交 `aaea0ab` 保留在 `develop/v2` 歷史中。beta.1 開發版留在本機，正式站維持 v1.1.0。
