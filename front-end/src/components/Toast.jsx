import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';

export default function Toast({ toasts }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-60 flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="bg-slate-900 text-white px-4.5 py-3 rounded-xl shadow-xl flex items-center gap-3 text-sm font-medium animate-slide-in pointer-events-auto border-l-4 border-emerald-500"
          style={{ borderLeftColor: t.type === 'info' ? '#dc2626' : '#10b981' }}
        >
          {t.type === 'info' ? (
            <Info className="w-5 h-5 text-red-500 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
