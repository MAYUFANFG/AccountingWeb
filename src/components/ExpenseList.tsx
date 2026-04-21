"use client";

import { useState } from "react";
import { deleteDoc, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Expense, Member } from "@/types";

type Props = {
  ledgerId: string;
  members: Member[];
  expenses: Expense[];
  meId: string | null;
};

export default function ExpenseList({
  ledgerId,
  members,
  expenses,
  meId,
}: Props) {
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const remove = async (expenseId: string) => {
    if (!confirm("確定刪除這筆支出？")) return;
    try {
      await deleteDoc(doc(db, "ledgers", ledgerId, "expenses", expenseId));
    } catch (e) {
      console.error(e);
      alert("刪除失敗");
    }
  };

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-xl p-6 text-center text-sm text-slate-400">
        還沒有任何支出
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl divide-y divide-slate-100">
      {expenses.map((exp) => {
        const date = exp.createdAt
          ? new Date(exp.createdAt).toLocaleDateString("zh-TW", {
              month: "numeric",
              day: "numeric",
            })
          : "";
        const payerLabel =
          exp.payers.length === 1
            ? memberMap.get(exp.payers[0].memberId)?.name ?? "?"
            : `${exp.payers.length} 人`;
        const payerColor =
          exp.payers.length === 1
            ? memberMap.get(exp.payers[0].memberId)?.color
            : undefined;
        const expanded = expandedId === exp.id;
        const splitLabel =
          exp.splitType === "equal" ? "平均分" : "自訂金額";
        return (
          <div key={exp.id}>
            <button
              onClick={() => setExpandedId(expanded ? null : exp.id)}
              className="w-full flex items-center justify-between p-4 gap-3 text-left hover:bg-slate-50"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium truncate">{exp.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span style={{ color: payerColor ?? "#64748b" }}>●</span>{" "}
                  {payerLabel} 付 · 分 {exp.shares.length} 人
                  {date && <span className="ml-2">{date}</span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold whitespace-nowrap">
                  ${exp.amount.toLocaleString()}
                </span>
                <span
                  className={`text-slate-300 text-xs transition-transform ${
                    expanded ? "rotate-180" : ""
                  }`}
                >
                  ▾
                </span>
              </div>
            </button>

            {expanded && (
              <div className="px-4 pb-4 -mt-1 space-y-3 bg-slate-50/60 border-t border-slate-100">
                <div className="pt-3 space-y-1">
                  <p className="text-xs font-medium text-slate-500">
                    付款（{exp.payers.length} 人）
                  </p>
                  {exp.payers.map((p) => {
                    const m = memberMap.get(p.memberId);
                    return (
                      <div
                        key={p.memberId}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ background: m?.color ?? "#cbd5e1" }}
                          />
                          <span>{m?.name ?? "?"}</span>
                        </div>
                        <span className="font-medium">
                          ${p.amount.toLocaleString()}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium text-slate-500">
                    分攤（{splitLabel}，{exp.shares.length} 人）
                  </p>
                  {exp.shares.map((s) => {
                    const m = memberMap.get(s.memberId);
                    return (
                      <div
                        key={s.memberId}
                        className="flex items-center justify-between text-sm"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ background: m?.color ?? "#cbd5e1" }}
                          />
                          <span>{m?.name ?? "?"}</span>
                        </div>
                        <span>${s.amount.toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>

                {exp.createdBy === meId && (
                  <div className="pt-1">
                    <button
                      onClick={() => remove(exp.id)}
                      className="text-xs text-red-500 hover:text-red-700 underline"
                    >
                      刪除這筆支出
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
