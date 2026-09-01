import { CircleDollarSign, X } from 'lucide-react';
import { formatMoney } from '../../utils/formatters';

export default function SettleModal({
  settleTarget,
  wallet,
  settleLoading,
  onClose,
  onConfirm,
}) {
  if (!settleTarget) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#131724]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <CircleDollarSign size={20} className="text-emerald-500" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Settle Up Debt</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-zinc-800 dark:bg-zinc-900/60">
            <p className="text-xs font-bold text-slate-500 dark:text-zinc-400">You are paying</p>
            <p className="mt-1 font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {formatMoney(settleTarget.amount)}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-800 dark:text-zinc-200">
              to <strong>{settleTarget.name}</strong>
            </p>
          </div>

          <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-zinc-400 px-1">
            <span>Your Wallet Balance:</span>
            <span className="font-mono text-slate-800 dark:text-zinc-200">{formatMoney(wallet.balance)}</span>
          </div>

          {Number(wallet.balance) < Number(settleTarget.amount) && (
            <p className="rounded-lg bg-red-500/10 p-2.5 text-xs font-bold text-red-600 dark:text-red-400">
              ⚠️ Insufficient wallet balance. You need {formatMoney(settleTarget.amount - wallet.balance)} more to settle this debt.
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={settleLoading || Number(wallet.balance) < Number(settleTarget.amount)}
              className="btn-primary-black flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider disabled:opacity-50 dark:btn-primary-cyan"
            >
              {settleLoading ? 'Processing...' : 'Confirm & Settle'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

