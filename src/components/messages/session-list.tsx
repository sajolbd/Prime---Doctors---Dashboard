'use client';

import type { ChatSession } from '@/types';

export function SessionList({
  sessions,
  activeId,
  onSelect,
}: {
  sessions: ChatSession[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  const sorted = [...sessions].sort((a, b) => (a.lastMessageAt < b.lastMessageAt ? 1 : -1));

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
      <p className="border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted">
        Conversations ({sorted.length})
      </p>
      <div className="max-h-[70dvh] overflow-y-auto">
        {sorted.map((session) => (
          <button
            key={session.id}
            onClick={() => onSelect(session.id)}
            className={`flex w-full items-start justify-between gap-2 border-b border-border px-4 py-3 text-left transition-colors ${
              session.id === activeId ? 'bg-primary-soft' : 'hover:bg-primary-soft/50'
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{session.patientName}</p>
              <p className="truncate text-xs text-muted">{session.contextProblem}</p>
              <p className="mt-1 text-[11px] text-muted">{new Date(session.lastMessageAt).toLocaleTimeString()}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {session.agentUnread > 0 ? (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cta px-1.5 text-[11px] font-bold text-white">
                  {session.agentUnread}
                </span>
              ) : null}
              {session.status === 'closed' ? <span className="text-[10px] text-muted">closed</span> : null}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
