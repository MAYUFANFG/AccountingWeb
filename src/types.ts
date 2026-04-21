export type Ledger = {
  id: string;
  name: string;
  createdAt: number;
};

export type Member = {
  id: string;
  name: string;
  color: string;
  createdAt: number;
};

export type Share = {
  memberId: string;
  amount: number;
};

export type Expense = {
  id: string;
  title: string;
  amount: number;
  payers: Share[];
  splitType: "equal" | "custom";
  shares: Share[];
  createdAt: number;
  createdBy: string;
};

export type Settlement = {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  note?: string;
  createdAt: number;
  createdBy: string;
};

export type RecentLedger = {
  id: string;
  name: string;
  lastVisited: number;
};
