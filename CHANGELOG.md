# 更新紀錄

## Unreleased

### Changed

- Phase 04-A：四套「百軌 100 學分示範課綱」各合計 100 學分。機械工程系示範範本移除大三下無擋修關係的 2 學分專業選修「機器動力學」，保留既有存檔與舊版 JSON 匯入。

### Added

- 星圖視覺更新留待 Phase 04。

## v2.0.0-alpha.3｜Interface Refinement

### Changed

- 等高課程卡、卡內「查看更多」與桌面側欄／手機抽屜。
- 主要工具與次要工具分組，學分分析及課程關聯按需展開。

### Fixed

- 修正工具列溢出、學分拆行及長課名推高卡片。

## v2.0.0-alpha.2｜Orbit Navigator

### Added

- 自訂目標、已修與預選分帳、差額、八學期學分分析。
- 課程詳情、先修與下游關聯、獨立的未來路徑預覽。
- 連鎖回鎖與刪除確認、單次復原及觸控可用的編輯入口。

### Compatibility

- 舊資料使用預設 100 學分。v1.1.0 可匯入課程，但不會保存新增的規劃目標。

## v2.0.0-alpha.1｜First Journey

### Added

- 三條首頁路徑、可跳過及重開的操作引導，以及逐列批次匯入預覽。

### Changed

- JSON 改列進階選項，保留已驗證的先修資料。首頁補充存檔與備份說明。

### Fixed

- 取代現有星圖前會確認。錯誤文字輸入不再直接匯入。

### Known Issues

- 範本供示範，機械系課綱仍待官方來源核對。預覽版不部署至正式 Pages。

## v1.1.0｜Online & Offline Edition

### Added

- 單檔離線 HTML、本機打包及線上下載入口。
### Changed

- 完整發布流程同時產出網站與離線檔。
### Fixed

- 使用內嵌 favicon，避免網域根目錄請求。
### Known Issues

- 離線存檔依瀏覽器及檔案路徑而異。使用 JSON 備份。

## v1.0.0｜Original MVP

### Added

- 八學期畫布、四套範本、先修解鎖、自訂課綱、JSON 匯入匯出、星圖與 1600 × 1000 PNG。
- 首次 GitHub Pages 發布。
### Known Issues

- 此版沒有正式的單檔離線 HTML。
