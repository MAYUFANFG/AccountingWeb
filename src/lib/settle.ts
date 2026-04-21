import { Expense, Member, Settlement } from "@/types";

export type Transfer = { from: string; to: string; amount: number };

export function computeBalances(
  members: Member[],
  expenses: Expense[],
  settlements: Settlement[] = []
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const m of members) balances[m.id] = 0;

  for (const exp of expenses) {
    for (const p of exp.payers) {
      if (balances[p.memberId] === undefined) balances[p.memberId] = 0;
      balances[p.memberId] += p.amount;
    }
    for (const share of exp.shares) {
      if (balances[share.memberId] === undefined) balances[share.memberId] = 0;
      balances[share.memberId] -= share.amount;
    }
  }

  for (const s of settlements) {
    if (balances[s.fromId] === undefined) balances[s.fromId] = 0;
    if (balances[s.toId] === undefined) balances[s.toId] = 0;
    balances[s.fromId] += s.amount;
    balances[s.toId] -= s.amount;
  }
  return balances;
}

export function minimizeTransfers(
  balances: Record<string, number>
): Transfer[] {
  const creditors: { id: string; amount: number }[] = [];
  const debtors: { id: string; amount: number }[] = [];

  for (const [id, bal] of Object.entries(balances)) {
    const rounded = Math.round(bal * 100) / 100;
    if (rounded > 0.01) creditors.push({ id, amount: rounded });
    else if (rounded < -0.01) debtors.push({ id, amount: -rounded });
  }

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].amount, creditors[j].amount);
    const rounded = Math.round(amt * 100) / 100;
    if (rounded > 0) {
      transfers.push({
        from: debtors[i].id,
        to: creditors[j].id,
        amount: rounded,
      });
    }
    debtors[i].amount -= amt;
    creditors[j].amount -= amt;
    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }
  return transfers;
}
