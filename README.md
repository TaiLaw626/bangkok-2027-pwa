# 曼谷之旅 2027 PWA（密碼加密版）

Taigor 曼谷之旅（2027-02-09–14）行程 PWA，由 Muse 空間「曼谷之旅 2027」匯出打包，
內容以密碼加密，開頁要入密碼先睇到。

## 內容
- `index.html` — 密碼門（gate），本身冇行程內容
- `payload.enc` — 加密咗嘅行程頁（AES-256-GCM，PBKDF2-SHA256 600,000 次，gzip 後加密）
- `tools/encrypt.mjs` — 重新加密工具
- `manifest.webmanifest` — PWA manifest
- `sw.js` — service worker（離線快取，包括加密 payload）
- `icons/` — 192 / 512 / maskable 圖示
- `.plain/` — 未加密原稿，**已 gitignore，永遠唔好 commit**

## 開啟
開連結 → 入密碼 → 睇到行程。剔「記住呢部裝置 30 日」之後，
嗰部機 30 日內唔使再入密碼；頁面右上角「鎖定」可以即刻取消記住。
加入主畫面即可離線使用（離線都解到密，記住咗就直入）。

## 更新內容 / 改密碼
1. 喺 Muse 空間改完，重新匯出，覆蓋 `.plain/index.html`
2. 重新加密（密碼經環境變數或 stdin 傳入，唔好寫入任何檔案）：
   `PWA_PASSWORD='…' node tools/encrypt.mjs`
3. 將 `sw.js` 入面 CACHE 版本號 +1，commit push

改密碼 = 用新密碼重新加密再部署。注意：舊版 payload 已經俾人下載咗嘅，
仍然可以用舊密碼解開，改密碼收唔返舊副本。

## 安全限制（要知）
- 呢個係「共用密碼」模式：冇逐個人 approve、冇得逐個收回權限。
  知道密碼嘅人可以轉發密碼、或者儲存解開咗嘅內容。
- 加密係真加密（AES-256-GCM），repo 同網頁原始碼入面冇明文行程；
  但任何人都可以下載 `payload.enc` 離線慢慢試密碼（brute force）。
  PBKDF2 600,000 次令每次試都慢，但**短／純數字密碼仍然弱**，
  建議用長啲嘅密碼短語。
- 「記住裝置」係將解鎖匙存喺嗰部機瀏覽器 30 日；
  任何人用嗰部機／嗰個瀏覽器 profile 都可以直接開，直到到期或撳「鎖定」。
- Git 歷史已重寫，舊明文版本唔喺 repo 入面；push 之前唔好將 `.plain/` 加返入去。
