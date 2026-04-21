# 本機啟動

## 1. 安裝依賴

```bash
npm install
```

需要 Node.js 18 以上（用 `node -v` 確認）。

## 2. 設定 Firebase 連線

複製環境變數範本：

```bash
cp .env.local.example .env.local
```

打開 `.env.local`，填入 Firebase 專案的 Web 設定值（6 個欄位，從 [Firebase Console](https://console.firebase.google.com) → 專案設定 → 你的應用程式 取得）：

```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

值不要加引號。

## 3. 啟動

```bash
npm run dev
```

打開 http://localhost:3000。

改完 `.env.local` 需要重啟 `npm run dev` 才會生效。
