"use client";

import { useMemo, useState } from "react";
import { Expense, Member, Settlement } from "@/types";
import { computeBalances, minimizeTransfers } from "@/lib/settle";
import RepaymentDialog from "./RepaymentDialog";

type Props = {
  ledgerId: string;
  members: Member[];
  expenses: Expense[];
  settlements: Settlement[];
  me: Member | null;
};

type Prefill = {
  fromId?: string;
  toId?: string;
  amount?: number;
};

export default function SettlementPanel({
  ledgerId,
  members,
  expenses,
  settlements,
  me,
}: Props) {
  const [showRepay, setShowRepay] = useState(false);
  const [prefill, setPrefill] = useState<Prefill>({});

  const { balances, transfers } = useMemo(() => {
    const bals = computeBalances(members, expenses, settlements);
    const trs = minimizeTransfers(bals);
    return { balances: bals, transfers: trs };
  }, [members, expenses, settlements]);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  const openRepay = (pre: Prefill) => {
    setPrefill(pre);
    setShowRepay(true);
  };

  if (members.length === 0) return null;

  return (
    <div className="bg-white rounded-xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">結算</p>
        <p className="text-xs text-slate-500">
          總支出 ${total.toLocaleString()}
        </p>
      </div>

      <div className="space-y-1.5">
        {members.map((m) => {
          const bal = Math.round((balances[m.id] ?? 0) * 100) / 100;
          const positive = bal > 0.01;
          const negative = bal < -0.01;
          return (
            <div
              key={m.id}
              className="flex items-center justify-between text-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ background: m.color }}
                />
                <span>{m.name}</span>
              </div>
              <span
                className={
                  positive
                    ? "text-emerald-600 font-medium"
                    : negative
                    ? "text-red-600 font-medium"
                    : "text-slate-400"
                }
              >
                {positive ? "+" : ""}
                {bal.toLocaleString()}
              </span>
            </div>
          );
        })}
      </div>

      {transfers.length > 0 && (
        <div className="pt-3 border-t border-slate-100 space-y-1.5">
          <p className="text-xs font-medium text-slate-500">還款建議</p>
          {transfers.map((t, i) => {
            const from = memberMap.get(t.from);
            const to = memberMap.get(t.to);
            const involvesMe = me && (t.from === me.id || t.to === me.id);
            return (
              <div
                key={i}
                className={`flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm ${
                  involvesMe ? "bg-amber-50" : ""
                }`}
              >
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span
                    style={{ color: from?.color }}
                    className={me && t.from === me.id ? "font-semibold" : ""}
                  >
                    {from?.name}
                    {me && t.from === me.id && "（你）"}
                  </span>
                  <span className="text-slate-400">→</span>
                  <span
                    style={{ color: to?.color }}
                    className={me && t.to === me.id ? "font-semibold" : ""}
                  >
                    {to?.name}
                    {me && t.to === me.id && "（你）"}
                  </span>
                </div>
                <span className="font-medium whitespace-nowrap">
                  ${t.amount.toLocaleString()}
                </span>
                <button
                  onClick={() =>
                    openRepay({
                      fromId: t.from,
                      toId: t.to,
                      amount: t.amount,
                    })
                  }
                  className={`text-xs rounded-md px-2.5 py-1 whitespace-nowrap ${
                    involvesMe
                      ? "bg-slate-900 text-white hover:bg-slate-800"
                      : "border border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  已還款
                </button>
              </div>
            );
          })}
        </div>
      )}

      {transfers.length === 0 && (expenses.length > 0 || settlements.length > 0) && (
        <p className="text-xs text-center text-slate-400 pt-2">已結清</p>
      )}

      {me && members.length >= 2 && (
        <button
          onClick={() => openRepay({ fromId: me.id })}
          className="w-full text-xs border border-slate-200 rounded-lg py-2 text-slate-600 hover:bg-slate-50"
        >
          + 手動記錄還款
        </button>
      )}

      {settlements.length > 0 && (
        <div className="pt-3 border-t border-slate-100 space-y-1">
          <p className="text-xs font-medium text-slate-500">還款紀錄</p>
          {settlements.slice(0, 5).map((s) => {
            const from = memberMap.get(s.fromId);
            const to = memberMap.get(s.toId);
            return (
              <div
                key={s.id}
                className="flex items-center justify-between text-xs text-slate-500"
              >
                <div className="flex items-center gap-1.5">
                  <span style={{ color: from?.color }}>
                    {from?.name ?? "?"}
                  </span>
                  <span>還</span>
                  <span style={{ color: to?.color }}>{to?.name ?? "?"}</span>
                  {s.note && <span className="text-slate-400">· {s.note}</span>}
                </div>
                <span>${s.amount.toLocaleString()}</span>
              </div>
            );
          })}
        </div>
      )}

      {showRepay && me && (
        <RepaymentDialog
          ledgerId={ledgerId}
          members={members}
          me={me}
          defaultFromId={prefill.fromId}
          defaultToId={prefill.toId}
          defaultAmount={prefill.amount}
          onClose={() => setShowRepay(false)}
        />
      )}
    </div>
  );
}
