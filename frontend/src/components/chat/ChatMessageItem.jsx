import { Check, CircleDollarSign } from 'lucide-react';
import { formatMoney } from '../../utils/formatters';

export default function ChatMessageItem({ item, index, user }) {
  if (item.type === 'system') {
    return (
      <div
        key={item.id || index}
        className="mx-auto rounded-full border border-slate-200/90 bg-white/90 px-4 py-1.5 text-center text-xs font-bold text-slate-500 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-400"
      >
        {item.message}
      </div>
    );
  }

  if (item.type === 'payment') {
    const sent = item.direction === 'sent';
    return (
      <article
        key={item.id || index}
        className={`max-w-[86%] rounded-2xl border p-4 shadow-sm transition-all ${
          sent
            ? 'self-end border-[#8de0ff]/40 bg-[#e8fbfd] text-[#0a4d57] dark:border-cyan-500/30 dark:bg-[#0e2730] dark:text-cyan-100'
            : 'self-start border-emerald-300/40 bg-emerald-50 text-emerald-950 dark:border-emerald-500/30 dark:bg-[#0e2b20] dark:text-emerald-100'
        }`}
      >
        <div className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.16em]">
          <CircleDollarSign size={16} />
          {sent ? 'Demo Transfer Sent' : 'Demo Transfer Received'}
        </div>
        <p className="text-base font-black sm:text-lg font-mono">
          {sent
            ? `You sent ${formatMoney(item.amount)} to ${item.toName}`
            : `${item.fromName} sent you ${formatMoney(item.amount)}`}
        </p>
        {item.note ? (
          <p className="mt-2.5 break-words rounded-xl bg-white/80 p-3 text-xs font-semibold text-slate-800 dark:bg-black/30 dark:text-zinc-200">
            &ldquo;{item.note}&rdquo;
          </p>
        ) : null}
      </article>
    );
  }

  let settlementData = null;
  if (typeof item.message === 'string' && item.message.startsWith('__SYNC_SETTLEMENT__:')) {
    try {
      settlementData = JSON.parse(item.message.replace('__SYNC_SETTLEMENT__:', ''));
    } catch (e) {
      // ignore
    }
  }

  if (settlementData) {
    const isPayer = settlementData.fromUserId === user.id;
    const isReceiver = settlementData.toUserId === user.id;

    return (
      <article
        key={item.id || index}
        className={`mx-auto w-full max-w-lg rounded-2xl border p-4 shadow-sm transition-all ${
          isPayer
            ? 'border-amber-400/40 bg-[#fffdf8] text-amber-950 dark:border-amber-400/20 dark:bg-[#1a140f] dark:text-amber-100'
            : isReceiver
            ? 'border-emerald-400/40 bg-[#f6fef9] text-emerald-950 dark:border-emerald-400/20 dark:bg-[#0f1f17] dark:text-emerald-100'
            : 'border-cyan-500/30 bg-[#f8fdff] text-slate-800 dark:border-cyan-500/20 dark:bg-[#101a24] dark:text-cyan-100'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-black/5 pb-2.5 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-xs">
              <CircleDollarSign size={18} />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                Wallet Settlement
              </span>
              <p className="text-xs font-black">
                {settlementData.fromName} paid {settlementData.toName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 dark:text-emerald-300">
            <Check size={11} strokeWidth={3} />
            <span>Settled</span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">Amount Paid via SyncSpace Wallet</p>
            <p className="font-mono text-xl font-black text-emerald-600 dark:text-emerald-400">
              {formatMoney(settlementData.amount)}
            </p>
          </div>
          <div className="text-right text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
            <span>{new Date(item.createdAt || settlementData.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        </div>

        {settlementData.note ? (
          <p className="mt-2 text-xs font-medium text-slate-600 dark:text-zinc-300 italic bg-black/5 dark:bg-white/5 rounded-lg px-2.5 py-1">
            &ldquo;{settlementData.note}&rdquo;
          </p>
        ) : null}

        {isPayer ? (
          <p className="mt-2.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
            👉 You paid {formatMoney(settlementData.amount)} to settle your share with {settlementData.toName}.
          </p>
        ) : isReceiver ? (
          <p className="mt-2.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            👉 {settlementData.fromName} paid {formatMoney(settlementData.amount)} to settle their debt with you.
          </p>
        ) : null}
      </article>
    );
  }

  const isMine = item.userId === user.id;
  return (
    <article
      key={item.id || index}
      className={`max-w-[82%] rounded-2xl px-4 py-3 shadow-sm transition-all ${
        isMine
          ? 'self-end bg-[#131929] text-white ring-1 ring-cyan-500/20 dark:bg-[#38bdf8] dark:text-[#0b1120] dark:ring-0'
          : 'self-start border border-slate-200/90 bg-white text-slate-950 dark:border-zinc-800 dark:bg-[#131724] dark:text-white'
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-3">
        <p
          className={`text-[11px] font-black uppercase tracking-wider ${
            isMine ? 'text-[#8de0ff] dark:text-[#0b1120]/80' : 'text-[#157f8f] dark:text-[#8de0ff]'
          }`}
        >
          {isMine ? 'You' : item.name}
        </p>
      </div>
      <p className="break-words text-sm font-medium leading-relaxed">{item.message}</p>
    </article>
  );
}

