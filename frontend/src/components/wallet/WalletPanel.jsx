import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BadgeDollarSign,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Filter,
  Search,
  Wallet,
} from 'lucide-react';
import { apiFetch } from '../../api';
import { formatMoney } from '../../utils/formatters';

export default function WalletPanel({ wallet, refreshWallet }) {
  const [people, setPeople] = useState([]);
  const [search, setSearch] = useState('');
  const [transferFilter, setTransferFilter] = useState('all');
  const [transferSearch, setTransferSearch] = useState('');
  const [recipient, setRecipient] = useState(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(async () => {
      try {
        const data = await apiFetch(`/api/users?search=${encodeURIComponent(search)}`);
        setPeople(data.users || []);
      } catch (error) {
        setMessage(error.message);
      }
    }, 250);

    return () => clearTimeout(timeout);
  }, [search]);

  const sendMoney = async (event) => {
    event.preventDefault();
    if (!recipient) return;

    setLoading(true);
    setMessage('');

    try {
      const data = await apiFetch('/api/transfers', {
        method: 'POST',
        body: JSON.stringify({
          toUserId: recipient.id,
          amount,
          note,
        }),
      });

      setMessage(data.message);
      setAmount('');
      setNote('');
      setRecipient(null);
      await refreshWallet(transferFilter, transferSearch);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside className="flex min-h-0 w-full flex-col bg-[#f7f8fb] text-[#171923] transition-colors duration-300 lg:w-[370px] dark:bg-[#0c0f17] dark:text-white">
      {/* Wallet Balance Header */}
      <div className="border-b border-slate-200/80 p-5 dark:border-zinc-800">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#1b2234] to-[#0f121e] p-5 text-white shadow-xl ring-1 ring-white/10 dark:ring-cyan-500/20">
          <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-cyan-500/20 blur-2xl" />
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#8de0ff]">Demo Balance</p>
              <h2 className="mt-1 font-mono text-3xl font-black tracking-tight sm:text-4xl">{formatMoney(wallet.balance)}</h2>
            </div>
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#8de0ff] text-[#0f1422] shadow-lg shadow-cyan-500/30">
              <Wallet size={22} />
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-400">
            <CreditCard size={14} className="text-[#8de0ff]" />
            <span>Instant realtime wallet demo credits</span>
          </div>
        </div>

        {/* Transfer Form */}
        <form
          onSubmit={sendMoney}
          className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-[#131724]"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-xs font-black uppercase tracking-wider text-slate-700 dark:text-zinc-300">
              {recipient ? `To: ${recipient.name}` : 'Select a recipient below'}
            </span>
            {recipient ? (
              <button
                type="button"
                onClick={() => setRecipient(null)}
                className="text-xs font-black text-[#157f8f] transition hover:underline dark:text-[#8de0ff]"
              >
                Clear
              </button>
            ) : null}
          </div>

          <label className="grid gap-1 text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Amount (Rs.)
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-mono text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#19a7b8] focus:ring-4 focus:ring-[#19a7b8]/15 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#38bdf8] dark:focus:ring-[#38bdf8]/20"
            />
          </label>

          <label className="grid gap-1 text-xs font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Note
            <input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={160}
              placeholder="e.g. Dinner share, coffee..."
              className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#19a7b8] focus:ring-4 focus:ring-[#19a7b8]/15 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#38bdf8] dark:focus:ring-[#38bdf8]/20"
            />
          </label>

          <button
            type="submit"
            disabled={!recipient || Number(amount) <= 0 || loading}
            className="btn-primary-black flex h-11 items-center justify-center gap-2 rounded-xl text-xs font-black uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-50 dark:btn-primary-cyan"
          >
            <CircleDollarSign size={16} />
            {loading ? 'Sending...' : 'Send Credits'}
          </button>
        </form>

        <p className="min-h-6 pt-1 text-xs font-bold text-[#b84d2e] dark:text-coral-300">{message}</p>
      </div>

      {/* Recipient Search & Activity */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm dark:border-zinc-800 dark:bg-[#131724]">
          <Search size={16} className="text-slate-400 dark:text-zinc-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search teammates..."
            className="h-11 min-w-0 flex-1 bg-transparent text-xs font-semibold text-slate-950 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-zinc-500"
          />
        </div>

        <div className="grid max-h-48 gap-1.5 overflow-y-auto pr-1">
          {people.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setRecipient(person)}
              className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 text-left shadow-sm transition-all ${
                recipient?.id === person.id
                  ? 'border-[#19a7b8] bg-[#e8fbfd] dark:border-[#38bdf8] dark:bg-[#38bdf8]/15'
                  : 'border-slate-200/90 bg-white hover:border-slate-300 dark:border-zinc-800 dark:bg-[#131724] dark:hover:border-zinc-700'
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#ffe7df] text-xs font-black text-[#b84d2e] dark:bg-coral-400/20 dark:text-coral-300">
                  {person.name[0]?.toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-bold text-slate-900 dark:text-zinc-100">{person.name}</span>
                  <span className="block truncate text-[11px] font-medium text-slate-500 dark:text-zinc-400">{person.email}</span>
                </span>
              </span>
              <BadgeDollarSign size={17} className="shrink-0 text-[#19a7b8] dark:text-[#38bdf8]" />
            </button>
          ))}
        </div>

        {/* Recent Activity */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-600 dark:text-zinc-300">
            <Clock3 size={15} />
            Recent Activity
          </div>

          <div className="mb-3 grid gap-2">
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/80 p-1 dark:bg-zinc-800/80">
              {['all', 'sent', 'received'].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setTransferFilter(item);
                    refreshWallet(item, transferSearch);
                  }}
                  className={`rounded-lg py-1.5 text-[11px] font-black capitalize transition-all ${
                    transferFilter === item
                      ? 'bg-white text-slate-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm dark:border-zinc-800 dark:bg-[#131724]">
              <Filter size={14} className="text-slate-400 dark:text-zinc-500" />
              <input
                value={transferSearch}
                onChange={(event) => {
                  const value = event.target.value;
                  setTransferSearch(value);
                  refreshWallet(transferFilter, value);
                }}
                placeholder="Filter transfers..."
                className="h-9 min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-950 outline-none placeholder:text-slate-400 dark:text-white dark:placeholder:text-zinc-500"
              />
            </div>
          </div>

          <div className="grid gap-2">
            {wallet.transfers.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-white px-3 py-4 text-center text-xs font-semibold text-slate-500 shadow-sm dark:border-zinc-800 dark:bg-[#131724] dark:text-zinc-400">
                No transfers recorded yet.
              </p>
            ) : (
              wallet.transfers.map((transfer) => {
                const sent = transfer.direction === 'sent';
                return (
                  <div
                    key={transfer.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm transition-all hover:border-slate-300 dark:border-zinc-800 dark:bg-[#131724] dark:hover:border-zinc-700"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-slate-900 dark:text-zinc-100">{transfer.otherUser}</p>
                      <p className="truncate text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                        {transfer.note || (sent ? 'Sent demo money' : 'Received demo money')}
                      </p>
                    </div>
                    <div
                      className={`flex shrink-0 items-center gap-1 font-mono text-xs font-extrabold ${
                        sent ? 'text-[#b84d2e] dark:text-coral-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {sent ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}
                      {formatMoney(transfer.amount)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

