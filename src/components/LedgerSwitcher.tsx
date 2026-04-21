"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RecentLedger } from "@/types";
import { loadRecentLedgers } from "@/lib/recent";

type Props = {
  currentId: string;
  currentName: string;
};

export default function LedgerSwitcher({ currentId, currentName }: Props) {
  const [open, setOpen] = useState(false);
  const [recents, setRecents] = useState<RecentLedger[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    setRecents(loadRecentLedgers().filter((r) => r.id !== currentId));
  }, [open, currentId]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const switchTo = (id: string) => {
    setOpen(false);
    router.push(`/l/${id}`);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 text-left hover:text-slate-600"
      >
        <h1 className="text-xl font-bold truncate">{currentName}</h1>
        <span className="text-slate-400 text-sm">▾</span>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1 w-64 bg-white rounded-lg border border-slate-200 shadow-lg z-40 py-1">
          {recents.length > 0 ? (
            <>
              <p className="text-xs text-slate-400 px-3 py-1.5">切換到其他帳本</p>
              {recents.map((r) => (
                <button
                  key={r.id}
                  onClick={() => switchTo(r.id)}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50"
                >
                  {r.name}
                </button>
              ))}
              <div className="border-t border-slate-100 my-1" />
            </>
          ) : (
            <p className="text-xs text-slate-400 px-3 py-2">
              還沒有其他帳本
            </p>
          )}
          <button
            onClick={() => {
              setOpen(false);
              router.push("/");
            }}
            className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
          >
            回首頁 / 建立新帳本
          </button>
        </div>
      )}
    </div>
  );
}
