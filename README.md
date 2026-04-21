# 分帳記帳

多人即時分帳的 Web 應用。建立帳本後把網址傳給朋友，大家就能一起記支出、算結算。

## 特色

- **零門檻加入**：沒有註冊、沒有邀請碼，網址就是通行證。
- **即時同步**：任何人記一筆，其他人畫面立刻更新（Firestore realtime）。
- **多付款人 + 自訂分攤**：支援「好幾個人合付一筆」和自訂每人分攤金額。
- **最少轉帳結算**：自動算出誰欠誰、建議最少次轉帳就能結清。
- **還款記錄**：可標記「已還款」，進帳結算視為完成。
- **記住你的名字**：首頁輸入一次暱稱，之後建立/加入帳本自動帶入。
- **最近帳本列表**：首頁顯示你最近開過的帳本，快速回去繼續。

## 技術棧

| 層 | 選擇 |
|---|---|
| 前端框架 | Next.js 14（App Router）+ TypeScript |
| 樣式 | Tailwind CSS |
| 資料庫 | Firebase Firestore（Spark 免費方案） |
| 即時同步 | Firestore `onSnapshot` 訂閱 |
| 部署 | Vercel / Cloudflare Pages / 任何支援 Next.js 的平台 |
| 身份識別 | 無登入系統；瀏覽器 localStorage 記住每本帳本對應的成員 |

## 專案結構

```
src/
├─ app/
│  ├─ page.tsx              首頁：建立 / 加入 / 最近帳本
│  ├─ layout.tsx
│  ├─ globals.css
│  └─ l/[id]/page.tsx       帳本頁：成員、支出、結算、還款
├─ components/
│  ├─ JoinDialog.tsx        首次進入帳本選 / 新增成員
│  ├─ MemberBar.tsx         成員列表
│  ├─ AddExpenseDialog.tsx  新增支出（多付款人、平均 / 自訂分攤）
│  ├─ ExpenseList.tsx       支出列表（可展開看明細、建立者可刪）
│  ├─ SettlementPanel.tsx   餘額 + 還款建議 + 還款記錄
│  ├─ RepaymentDialog.tsx   記錄還款
│  └─ LedgerSwitcher.tsx    帳本切換器
├─ lib/
│  ├─ firebase.ts           Firebase 初始化
│  ├─ settle.ts             淨額計算 + 最少轉帳演算法（貪婪配對）
│  ├─ recent.ts             最近帳本 localStorage
│  ├─ profile.ts            使用者名字 localStorage
│  └─ colors.ts             成員顯示顏色
└─ types.ts                 Ledger / Member / Expense / Share / Settlement / RecentLedger
```

## 資料模型（Firestore）

```
ledgers/{ledgerId}
  ├─ name, createdAt
  ├─ members/{memberId}
  │    └─ name, color, createdAt
  ├─ expenses/{expenseId}
  │    └─ title, amount, payers[], splitType, shares[], createdAt, createdBy
  └─ settlements/{settlementId}
       └─ fromId, toId, amount, note, createdAt, createdBy
```

`payers` 與 `shares` 都是 `{ memberId, amount }` 陣列，支援多付款人與任意分攤比例。

## 身份識別機制

- **使用者名字**：首頁輸入，存在 `localStorage["user:name"]`。
- **帳本內的成員**：進每本帳本選一個「你是誰」，對應寫入 `localStorage["member:{ledgerId}"]`。
- **最近帳本**：開過的帳本存在 `localStorage["ledgers:recent"]`，最多 10 個。

換裝置 / 換瀏覽器 / 清快取 → 這些記憶會消失，需要重新選身份。這是刻意設計，好處是零門檻，壞處是無法跨裝置同步。

## 安全模型

- **知道 ledger URL 就能讀寫該帳本**（網址本身是 token）。
- Firestore Rules 限制：可新增資料、可刪除支出 / 還款記錄，但不可修改已建立的帳本名稱與成員（避免被惡搞）。
- 適合朋友間使用，**不建議用來記敏感財務資料**。

## 怎麼跑起來

見 [run.md](run.md)。

## 授權

個人 / 朋友間使用。
