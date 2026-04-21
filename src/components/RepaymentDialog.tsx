"use client";

import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Member } from "@/types";

type Props = {
  ledgerId: string;
  members: Member[];
  me: Member;
  defaultFromId?: string;
  defaultToId?: string;
  defaultAmount?: number;
  onClose: () => void;
};

export default function RepaymentDialog({
  ledgerId,
  members,
  me,
  defaultFromId,
  defaultToId,
  defaultAmount,
  onClose,
}: Props) {
  const [fromId, setFromId] = useState<string>(defaultFromId ?? me.id);
  const [toId, setToId] = useState<string>(
    defaultToId ?? members.find((m) => m.id !== me.id)?.id ?? ""
  );
  const [amount, setAmount] = useState<string>(
    defaultAmount !== undefined ? String(defaultAmount) : ""
  );
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const amountNum = parseFloat(amount);
  const valid =
    fromId &&
    toId &&
    fromId !== toId &&
    !isNaN(amountNum) &&
    amountNum > 0;

  const submit = async () => {
    if (!valid || submitting) return;
    setSubmitting(true);
    try {
      await addDoc(collection(db, "ledgers", ledgerId, "settlements"), {
        fromId,
        toId,
        amount: Math.round(amountNum * 100) / 100,
        note: note.trim(),
        createdAt: serverTimestamp(),
        createdBy: me.id,
      });
      onClose();
    } catch (e) {
      console.error(e);
      alert("記錄失敗");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
      <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">記錄還款</h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-900 text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-slate-500">誰還款</label>
            <select
              className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>
          <div className="pb-2 text-slate-400">→</div>
          <div className="flex-1 space-y-1">
            <label className="text-xs font-medium text-slate-500">還給誰</label>
            <select
              className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
              value={toId}
              onChange={(e) => setToId(e.target.value)}
            >
              {members
                .filter((m) => m.id !== fromId)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-500">金額</label>
          <input
            type="number"
            inputMode="decimal"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-500">備註（可選）</label>
          <input
            className="w-full border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
            placeholder="例如：Line Pay、現金"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <button
          disabled={!valid || submitting}
          onClick={submit}
          className="w-full bg-slate-900 text-white rounded-lg py-3 font-medium disabled:opacity-40"
        >
          {submitting ? "記錄中..." : "記錄還款"}
        </button>
      </div>
    </div>
  );
}
