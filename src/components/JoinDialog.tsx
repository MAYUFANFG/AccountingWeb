"use client";

import { useEffect, useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Member } from "@/types";
import { pickColor } from "@/lib/colors";
import { getMyName } from "@/lib/profile";

type Props = {
  ledgerId: string;
  members: Member[];
  onJoined: (memberId: string) => void;
  onClose: () => void;
  canClose: boolean;
};

export default function JoinDialog({
  ledgerId,
  members,
  onJoined,
  onClose,
  canClose,
}: Props) {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const saved = getMyName();
    if (saved) setName(saved);
  }, []);

  const pickExisting = (id: string) => onJoined(id);

  const create = async () => {
    const trimmed = name.trim();
    if (!trimmed || submitting) return;
    if (members.find((m) => m.name === trimmed)) {
      alert("已有同名成員，請改用其他名字或直接點選上面的名字加入");
      return;
    }
    setSubmitting(true);
    try {
      const ref = await addDoc(
        collection(db, "ledgers", ledgerId, "members"),
        {
          name: trimmed,
          color: pickColor(members.length),
          createdAt: serverTimestamp(),
        }
      );
      onJoined(ref.id);
    } catch (e) {
      console.error(e);
      alert("新增失敗");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold">你是誰？</h2>
          <p className="text-sm text-slate-500 mt-1">
            選已經在帳本裡的成員，或輸入名字加入。
          </p>
        </div>

        {members.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-500">已在帳本中</p>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => (
                <button
                  key={m.id}
                  onClick={() => pickExisting(m.id)}
                  className="flex items-center gap-2 border border-slate-200 rounded-full px-3 py-1.5 text-sm hover:bg-slate-50"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: m.color }}
                  />
                  {m.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500">或新增成員</p>
          <div className="flex gap-2">
            <input
              className="flex-1 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900"
              placeholder="輸入你的名字"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && create()}
              autoFocus
            />
            <button
              onClick={create}
              disabled={!name.trim() || submitting}
              className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm disabled:opacity-40"
            >
              加入
            </button>
          </div>
        </div>

        {canClose && (
          <button
            onClick={onClose}
            className="w-full text-sm text-slate-500 hover:text-slate-700"
          >
            取消
          </button>
        )}
      </div>
    </div>
  );
}
