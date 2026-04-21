"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Expense, Ledger, Member, Settlement } from "@/types";
import JoinDialog from "@/components/JoinDialog";
import AddExpenseDialog from "@/components/AddExpenseDialog";
import MemberBar from "@/components/MemberBar";
import ExpenseList from "@/components/ExpenseList";
import SettlementPanel from "@/components/SettlementPanel";
import LedgerSwitcher from "@/components/LedgerSwitcher";
import { rememberLedger } from "@/lib/recent";

export default function LedgerPage() {
  const params = useParams<{ id: string }>();
  const ledgerId = params.id;

  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [showJoin, setShowJoin] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "ledgers", ledgerId), (snap) => {
      if (!snap.exists()) {
        setNotFound(true);
        return;
      }
      const data = snap.data();
      setLedger({
        id: snap.id,
        name: data.name,
        createdAt: data.createdAt?.toMillis?.() ?? 0,
      });
      rememberLedger(snap.id, data.name);
    });
    return () => unsub();
  }, [ledgerId]);

  useEffect(() => {
    const q = query(
      collection(db, "ledgers", ledgerId, "members"),
      orderBy("createdAt", "asc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setMembers(
        snap.docs.map((d) => ({
          id: d.id,
          name: d.data().name,
          color: d.data().color,
          createdAt: d.data().createdAt?.toMillis?.() ?? 0,
        }))
      );
    });
    return () => unsub();
  }, [ledgerId]);

  useEffect(() => {
    const q = query(
      collection(db, "ledgers", ledgerId, "expenses"),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setExpenses(
        snap.docs.map((d) => {
          const data = d.data();
          const payers: Expense["payers"] = Array.isArray(data.payers)
            ? data.payers
            : data.payerId
            ? [{ memberId: data.payerId, amount: data.amount }]
            : [];
          return {
            id: d.id,
            title: data.title,
            amount: data.amount,
            payers,
            splitType: data.splitType,
            shares: data.shares ?? [],
            createdAt: data.createdAt?.toMillis?.() ?? 0,
            createdBy: data.createdBy,
          } as Expense;
        })
      );
    });
    return () => unsub();
  }, [ledgerId]);

  useEffect(() => {
    const q = query(
      collection(db, "ledgers", ledgerId, "settlements"),
      orderBy("createdAt", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setSettlements(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            fromId: data.fromId,
            toId: data.toId,
            amount: data.amount,
            note: data.note ?? "",
            createdAt: data.createdAt?.toMillis?.() ?? 0,
            createdBy: data.createdBy,
          } as Settlement;
        })
      );
    });
    return () => unsub();
  }, [ledgerId]);

  useEffect(() => {
    const saved = localStorage.getItem(`member:${ledgerId}`);
    if (saved) {
      setMeId(saved);
    } else {
      setShowJoin(true);
    }
  }, [ledgerId]);

  // If saved meId is no longer in members list (deleted elsewhere), re-prompt
  useEffect(() => {
    if (!meId || members.length === 0) return;
    if (!members.find((m) => m.id === meId)) {
      localStorage.removeItem(`member:${ledgerId}`);
      setMeId(null);
      setShowJoin(true);
    }
  }, [members, meId, ledgerId]);

  const me = useMemo(
    () => members.find((m) => m.id === meId) ?? null,
    [members, meId]
  );

  const onJoined = (memberId: string) => {
    localStorage.setItem(`member:${ledgerId}`, memberId);
    setMeId(memberId);
    setShowJoin(false);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (notFound) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-lg font-medium">找不到這個帳本</p>
          <a href="/" className="text-sm text-slate-500 underline mt-2 inline-block">
            回首頁建立新帳本
          </a>
        </div>
      </main>
    );
  }

  if (!ledger) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">載入中...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-2xl mx-auto p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <a
          href="/"
          className="text-xs text-slate-500 hover:text-slate-900 inline-flex items-center gap-1"
        >
          ← 首頁
        </a>
        <button
          onClick={copyLink}
          className="text-xs border border-slate-200 rounded-lg px-3 py-2 hover:bg-slate-100"
        >
          {copied ? "已複製" : "複製連結"}
        </button>
      </div>
      <header>
        <LedgerSwitcher currentId={ledger.id} currentName={ledger.name} />
        {me && (
          <p className="text-xs text-slate-500 mt-0.5">
            你是 <span style={{ color: me.color }}>●</span> {me.name}
          </p>
        )}
      </header>

      <MemberBar
        ledgerId={ledgerId}
        members={members}
        meId={meId}
        onSwitchMe={() => setShowJoin(true)}
      />

      <SettlementPanel
        ledgerId={ledgerId}
        members={members}
        expenses={expenses}
        settlements={settlements}
        me={me}
      />

      <div className="flex items-center justify-between pt-2">
        <h2 className="text-sm font-semibold text-slate-600">支出紀錄</h2>
        <button
          onClick={() => {
            if (!me) {
              setShowJoin(true);
              return;
            }
            if (members.length === 0) return;
            setShowAdd(true);
          }}
          className="bg-slate-900 text-white text-sm rounded-lg px-4 py-2 hover:bg-slate-800"
        >
          + 新增支出
        </button>
      </div>

      <ExpenseList
        ledgerId={ledgerId}
        members={members}
        expenses={expenses}
        meId={meId}
      />

      {showJoin && (
        <JoinDialog
          ledgerId={ledgerId}
          members={members}
          onJoined={onJoined}
          onClose={() => {
            if (meId) setShowJoin(false);
          }}
          canClose={!!meId}
        />
      )}

      {showAdd && me && (
        <AddExpenseDialog
          ledgerId={ledgerId}
          members={members}
          me={me}
          onClose={() => setShowAdd(false)}
        />
      )}
    </main>
  );
}
