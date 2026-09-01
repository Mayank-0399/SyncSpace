import { Plus, ReceiptText } from 'lucide-react';
import { formatMoney } from '../../utils/formatters';

export default function SplitwiseStatusBanner({
  netTotal,
  debts,
  onOpenSplitBill,
  onOpenSettle,
}) {
  return (
    <div className="mx-4 mt-2.5 rounded-2xl border border-cyan-500/25 bg-white/90 p-3 shadow-xs backdrop-blur dark:border-cyan-500/15 dark:bg-[#121727] animate-in fade-in duration-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ReceiptText size={16} className="text-[#157f8f] dark:text-[#8de0ff]" />
          <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300">
            Splitwise Status:
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
              netTotal > 0.001
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : netTotal < -0.001
                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                : 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300'
            }`}
          >
            {netTotal > 0.001
              ? `You are owed ${formatMoney(netTotal)} overall`
              : netTotal < -0.001
              ? `You owe ${formatMoney(Math.abs(netTotal))} overall`
              : 'All settled up'}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenSplitBill}
          className="flex items-center gap-1 rounded-lg bg-[#38bdf8] px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#0c0f17] shadow-xs transition hover:bg-[#8de0ff] active:scale-95"
        >
          <Plus size={13} strokeWidth={3} />
          <span>Split Bill</span>
        </button>
      </div>

      {debts.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
          {debts.map((item) => {
            const iOwe = item.net < -0.001;
            const theyOwe = item.net > 0.001;
            if (!iOwe && !theyOwe) return null;
            return (
              <div
                key={item.userId}
                className={`flex items-center gap-2 rounded-xl border px-3 py-1 text-xs shadow-xs ${
                  iOwe
                    ? 'border-amber-400/40 bg-amber-50/90 text-amber-950 dark:border-amber-400/20 dark:bg-amber-950/30 dark:text-amber-200'
                    : 'border-emerald-400/40 bg-emerald-50/90 text-emerald-950 dark:border-emerald-400/20 dark:bg-emerald-950/30 dark:text-emerald-200'
                }`}
              >
                <span className="font-medium">
                  {iOwe ? (
                    <>You owe <strong className="font-extrabold">{item.name}</strong></>
                  ) : (
                    <><strong className="font-extrabold">{item.name}</strong> owes you</>
                  )}
                </span>
                <span className="font-mono font-black">{formatMoney(Math.abs(item.net))}</span>
                {iOwe && (
                  <button
                    type="button"
                    onClick={() => onOpenSettle(item.userId, Math.abs(item.net), item.name)}
                    className="rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white hover:bg-amber-700 shadow-xs active:scale-95"
                  >
                    Pay
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

