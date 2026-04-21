"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { RecentLedger } from "@/types";
import { forgetLedger, loadRecentLedgers } from "@/lib/recent";
import { getMyName, setMyName } from "@/lib/profile";
import { pickColor } from "@/lib/colors";

export default function Home() {
  const [myName, setMyNameState] = useState<string | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [recents, setRecents] = useState<RecentLedger[]>([]);
  const [joinId, setJoinId] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");
  const router = useRouter();

  useEffect(() => {
    const saved = getMyName();
    setMyNameState(saved);
    if (!saved) setEditingName(true);
    setRecents(loadRecentLedgers());
    setHydrated(true);
  }, []);

  const saveName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    setMyName(trimmed);
    setMyNameState(trimmed);
    setNameDraft("");
    setEditingName(false);
  };

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed || creating || !myName) return;
    setCreating(true);
    try {
      const ledgerRef = await addDoc(collection(db, "ledgers"), {
        name: trimmed,
        createdAt: serverTimestamp(),
      });
      const memberRef = await addDoc(
        collection(db, "ledgers", ledgerRef.id, "members"),
        {
          name: myName,
          color: pickColor(0),
          createdAt: serverTimestamp(),
        }
      );
      localStorage.setItem(`member:${ledgerRef.id}`, memberRef.id);
      router.push(`/l/${ledgerRef.id}`);
    } catch (e) {
      alert("建立失敗，請確認 Firebase 設定");
      console.error(e);
      setCreating(false);
    }
  };

  const openLedger = (id: string) => {
    router.push(`/l/${id}`);
  };

  const joinByLink = () => {
    const raw = joinId.trim();
    if (!raw) return;
    const match = raw.match(/\/l\/([^/?#]+)/);
    const id = match ? match[1] : raw;
    router.push(`/l/${id}`);
  };

  const remove = (id: string, ledgerName: string) => {
    const ok = confirm(
      `從清單移除「${ledgerName}」？\n\n帳本資料不會被刪除，之後用連結還能再加入。`
    );
    if (!ok) return;
    forgetLedger(id);
    setRecents(loadRecentLedgers());
  };

  if (!hydrated) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">載入中...</p>
      </main>
    );
  }

  if (!myName || editingName) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">你是誰？</h1>
            <p className="text-sm text-slate-500 mt-1">
              這個名字會出現在你加入的每一本帳本裡。
            </p>
          </div>
          <input
            className="w-full border border-slate-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-slate-900"
            placeholder="輸入你的名字"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveName()}
            autoFocus
          />
          <div className="flex gap-2">
            {myName && (
              <button
                onClick={() => {
                  setEditingName(false);
                  setNameDraft("");
                }}
                className="flex-1 border border-slate-200 rounded-lg py-3 text-slate-600 hover:bg-slate-50"
              >
                取消
              </button>
            )}
            <button
              className="flex-1 bg-slate-900 text-white rounded-lg py-3 font-medium hover:bg-slate-800 disabled:opacity-40"
              onClick={saveName}
              disabled={!nameDraft.trim()}
            >
              {myName ? "儲存" : "下一步"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-8 space-y-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold">分帳記帳</h1>
            <p className="text-sm text-slate-500 mt-1">
              你是 <span className="font-medium text-slate-700">{myName}</span>
            </p>
          </div>
          <button
            onClick={() => {
              setNameDraft(myName);
              setEditingName(true);
            }}
            className="text-xs text-slate-500 hover:text-slate-900 underline mt-1"
          >
            改名字
          </button>
        </div>

        {recents.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">你的帳本</p>
            <div className="space-y-1.5">
              {recents.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-2 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <button
                    onClick={() => openLedger(r.id)}
                    className="flex-1 text-left px-4 py-3"
                  >
                    <p className="font-medium text-sm">{r.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      上次開啟 {new Date(r.lastVisited).toLocaleDateString()}
                    </p>
                  </button>
                  <button
                    onClick={() => remove(r.id, r.name)}
                    className="text-slate-300 hover:text-red-500 px-3 py-3 text-sm"
                    aria-label="移除"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-2 text-xs">
          <button
            onClick={() => setMode("create")}
            className={`flex-1 rounded-lg py-2 border ${
              mode === "create"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-500 border-slate-200"
            }`}
          >
            建立帳本
          </button>
          <button
            onClick={() => setMode("join")}
            className={`flex-1 rounded-lg py-2 border ${
              mode === "join"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-500 border-slate-200"
            }`}
          >
            用連結加入
          </button>
        </div>

        {mode === "create" && (
          <div className="space-y-3">
            <input
              className="w-full border border-slate-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-slate-900"
              placeholder="帳本名稱，例如：日本旅行"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && create()}
            />
            <button
              className="w-full bg-slate-900 text-white rounded-lg py-3 font-medium hover:bg-slate-800 disabled:opacity-40"
              onClick={create}
              disabled={creating || !name.trim()}
            >
              {creating ? "建立中..." : "建立帳本"}
            </button>
          </div>
        )}

        {mode === "join" && (
          <div className="space-y-3">
            <input
              className="w-full border border-slate-200 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-slate-900"
              placeholder="貼上帳本連結或 ID"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && joinByLink()}
            />
            <button
              className="w-full bg-slate-900 text-white rounded-lg py-3 font-medium hover:bg-slate-800 disabled:opacity-40"
              onClick={joinByLink}
              disabled={!joinId.trim()}
            >
              打開帳本
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
