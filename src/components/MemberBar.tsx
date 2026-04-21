"use client";

import { Member } from "@/types";

type Props = {
  ledgerId: string;
  members: Member[];
  meId: string | null;
  onSwitchMe: () => void;
};

export default function MemberBar({ members, meId, onSwitchMe }: Props) {
  if (members.length === 0) {
    return (
      <div className="bg-white rounded-xl p-4 text-sm text-slate-500">
        還沒有成員
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-medium text-slate-500">
          成員 ({members.length})
        </p>
        <button
          onClick={onSwitchMe}
          className="text-xs text-slate-500 hover:text-slate-900"
        >
          切換 / 新增
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {members.map((m) => (
          <div
            key={m.id}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${
              m.id === meId
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: m.color }}
            />
            {m.name}
            {m.id === meId && <span className="text-[10px] opacity-70">(你)</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
