"use client";

import { useMemo, useState } from "react";
import { addDoc, collection, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Member, Share } from "@/types";

const todayString = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

type Props = {
  ledgerId: string;
  members: Member[];
  me: Member;
  onClose: () => void;
};

type PayerInput = { memberId: string; amount: string };
type ShareInput = { memberId: string; amount: string };

const round2 = (n: number) => Math.round(n * 100) / 100;

export default function AddExpenseDialog({
  ledgerId,
  members,
  me,
  onClose,
}: Props) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<string>(todayString());
  const [payers, setPayers] = useState<PayerInput[]>([
    { memberId: me.id, amount: "" },
  ]);
  const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
  const [participants, setParticipants] = useState<Set<string>>(
    new Set(members.map((m) => m.id))
  );
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const totalPaid = useMemo(
    () =>
      round2(
        payers.reduce((s, p) => {
          const n = parseFloat(p.amount);
          return s + (isNaN(n) ? 0 : n);
        }, 0)
      ),
    [payers]
  );

  const equalShares = useMemo<Share[]>(() => {
    if (splitMode !== "equal") return [];
    if (totalPaid <= 0) return [];
    const ids = Array.from(participants);
    if (ids.length === 0) return [];
    const perHead = Math.floor((totalPaid / ids.length) * 100) / 100;
    const remainder = round2(totalPaid - perHead * ids.length);
    return ids.map((id, idx) => ({
      memberId: id,
      amount: idx === 0 ? round2(perHead + remainder) : perHead,
    }));
  }, [splitMode, participants, totalPaid]);

  const customSharesArr = useMemo<Share[]>(() => {
    if (splitMode !== "custom") return [];
    return members
      .map((m) => {
        const raw = customShares[m.id];
        const n = raw === undefined || raw === "" ? 0 : parseFloat(raw);
        return { memberId: m.id, amount: isNaN(n) ? 0 : round2(n) };
      })
      .filter((s) => s.amount > 0);
  }, [splitMode, customShares, members]);

  const shares = splitMode === "equal" ? equalShares : customSharesArr;
  const totalShares = round2(shares.reduce((s, x) => s + x.amount, 0));

  const payerMembers = payers
    .map((p) => ({
      memberId: p.memberId,
      amount: round2(parseFloat(p.amount) || 0),
    }))
    .filter((p) => p.amount > 0 && p.memberId);

  const titleOk = title.trim().length > 0;
  const payersOk = payerMembers.length > 0 && totalPaid > 0;
  const sharesOk =
    shares.length > 0 && Math.abs(totalShares - totalPaid) < 0.02;
  const valid = titleOk && payersOk && sharesOk;

  const addPayer = () => {
    const used = new Set(payers.map((p) => p.memberId));
    const next = members.find((m) => !used.has(m.id));
    if (!next) return;
    setPayers([...payers, { memberId: next.id, amount: "" }]);
  };

  const removePayer = (idx: number) => {
    if (payers.length <= 1) return;
    setPayers(payers.filter((_, i) => i !== idx));
  };

  const updatePayer = (idx: number, patch: Partial<PayerInput>) => {
    setPayers(payers.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const toggleParticipant = (id: string) => {
    const next = new Set(participants);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setParticipants(next);
  };

  const splitEven = () => {
    if (totalPaid <= 0) return;
    const ids = members.map((m) => m.id);
    const perHead = Math.floor((totalPaid / ids.length) * 100) / 100;
    const remainder = round2(totalPaid - perHead * ids.length);
    const next: Record<string, string> = {};
    ids.forEach((id, idx) => {
      next[id] = String(idx === 0 ? round2(perHead + remainder) : perHead);
    });
    setCustomShares(next);
  };

  const submit = async () => {
    if (!valid || submitting) return;
    setSubmitting(true);
    try {
      const [y, m, d] = date.split("-").map(Number);
      const now = new Date();
      const picked = new Date(
        y,
        m - 1,
        d,
        now.getHours(),
        now.getMinutes(),
        now.getSeconds()
      );
      await addDoc(collection(db, "ledgers", ledgerId, "expenses"), {
        title: title.trim(),
        amount: totalPaid,
        payers: payerMembers,
        splitType: splitMode,
        shares,
        createdAt: Timestamp.fromDate(picked),
        createdBy: me.id,
      });
      onClose();
    } catch (e) {
      console.error(e);
      alert("新增失敗");
      setSubmitting(false);
    }
  };

  const diff = round2(totalShares - totalPaid);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">新增支出</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-900 text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex gap-2">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-slate-500">項目</label>
            <input
              className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
              placeholder="例如：晚餐、計程車"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-500">日期</label>
            <input
              type="date"
              className="border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-500">
              誰付了錢
            </label>
            <span className="text-xs text-slate-500">
              合計 ${totalPaid.toLocaleString()}
            </span>
          </div>
          {payers.map((p, idx) => {
            const used = new Set(
              payers.filter((_, i) => i !== idx).map((x) => x.memberId)
            );
            return (
              <div key={idx} className="flex items-center gap-2">
                <select
                  className="flex-1 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  value={p.memberId}
                  onChange={(e) =>
                    updatePayer(idx, { memberId: e.target.value })
                  }
                >
                  {members.map((m) => (
                    <option
                      key={m.id}
                      value={m.id}
                      disabled={used.has(m.id)}
                    >
                      {m.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="0"
                  className="w-28 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  value={p.amount}
                  onChange={(e) => updatePayer(idx, { amount: e.target.value })}
                />
                {payers.length > 1 && (
                  <button
                    onClick={() => removePayer(idx)}
                    className="text-slate-300 hover:text-red-500 text-lg leading-none w-6"
                    aria-label="移除"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
          {payers.length < members.length && (
            <button
              onClick={addPayer}
              className="text-xs text-slate-500 hover:text-slate-900 underline"
            >
              + 再加一位付款人
            </button>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-slate-500">
              怎麼分攤
            </label>
            <div className="flex rounded-lg border border-slate-200 overflow-hidden text-xs">
              <button
                onClick={() => setSplitMode("equal")}
                className={`px-3 py-1 ${
                  splitMode === "equal"
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-500"
                }`}
              >
                平均分
              </button>
              <button
                onClick={() => setSplitMode("custom")}
                className={`px-3 py-1 ${
                  splitMode === "custom"
                    ? "bg-slate-900 text-white"
                    : "bg-white text-slate-500"
                }`}
              >
                自訂金額
              </button>
            </div>
          </div>

          {splitMode === "equal" && (
            <>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => {
                  const active = participants.has(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleParticipant(m.id)}
                      className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm border ${
                        active
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-500 border-slate-200"
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ background: m.color }}
                      />
                      {m.name}
                    </button>
                  );
                })}
              </div>
              {totalPaid > 0 && participants.size > 0 && (
                <p className="text-xs text-slate-500">
                  每人約 ${(totalPaid / participants.size).toFixed(2)}
                </p>
              )}
            </>
          )}

          {splitMode === "custom" && (
            <>
              <div className="space-y-1.5">
                {members.map((m) => (
                  <div key={m.id} className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full flex-none"
                        style={{ background: m.color }}
                      />
                      <span className="text-sm truncate">{m.name}</span>
                    </div>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="0"
                      className="w-28 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                      value={customShares[m.id] ?? ""}
                      onChange={(e) =>
                        setCustomShares({
                          ...customShares,
                          [m.id]: e.target.value,
                        })
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between text-xs">
                <button
                  onClick={splitEven}
                  className="text-slate-500 hover:text-slate-900 underline"
                >
                  平均填入
                </button>
                <span
                  className={
                    Math.abs(diff) < 0.02
                      ? "text-slate-500"
                      : "text-red-500 font-medium"
                  }
                >
                  分攤合計 ${totalShares.toLocaleString()}
                  {Math.abs(diff) >= 0.02 &&
                    ` · 差 ${diff > 0 ? "+" : ""}${diff.toLocaleString()}`}
                </span>
              </div>
            </>
          )}
        </div>

        <button
          disabled={!valid || submitting}
          onClick={submit}
          className="w-full bg-slate-900 text-white rounded-lg py-3 font-medium disabled:opacity-40"
        >
          {submitting ? "新增中..." : "新增"}
        </button>
      </div>
    </div>
  );
}
