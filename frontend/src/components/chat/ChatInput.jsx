import { CircleDollarSign, Plus, ReceiptText, Send } from 'lucide-react';

export default function ChatInput({
  activeRoom,
  draft,
  setDraft,
  sendMessage,
  openPlusMenu,
  hasDebtsToPay,
  socketRef,
  typingTimerRef,
}) {
  if (!activeRoom) return null;

  return (
    <form
      onSubmit={sendMessage}
      className="flex items-center gap-2 border-t border-slate-200/80 bg-white p-3.5 sm:p-4 dark:border-zinc-800 dark:bg-[#131724]"
    >
      <button
        type="button"
        onClick={() => openPlusMenu('split-bill')}
        className="flex h-12 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-black uppercase tracking-wider text-slate-700 shadow-sm transition hover:border-[#19a7b8] hover:bg-cyan-50 hover:text-[#157f8f] dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-[#38bdf8] dark:hover:bg-cyan-950/30 dark:hover:text-[#8de0ff]"
        title="Split a bill with room members"
      >
        <Plus size={15} />
        <ReceiptText size={15} />
        <span className="hidden sm:inline">Split Bill</span>
      </button>

      {hasDebtsToPay ? (
        <button
          type="button"
          onClick={() => openPlusMenu('settle-debt')}
          className="flex h-12 shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-black uppercase tracking-wider text-slate-700 shadow-sm transition hover:border-amber-500 hover:bg-amber-50 hover:text-amber-700 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-amber-400 dark:hover:bg-amber-950/30 dark:hover:text-amber-300 animate-in fade-in"
          title="Settle up debt with a room member"
        >
          <CircleDollarSign size={15} />
          <span className="hidden sm:inline">Settle</span>
        </button>
      ) : null}

      <input
        value={draft}
        onChange={(event) => {
          const value = event.target.value;
          setDraft(value);

          try {
            const socket = socketRef.current;
            if (socket && activeRoom?.id) {
              socket.emit('room-typing', { roomId: activeRoom.id });
              if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
              typingTimerRef.current = setTimeout(() => {
                socket.emit('room-stop-typing', { roomId: activeRoom.id });
                typingTimerRef.current = null;
              }, 1500);
            }
          } catch (e) {
            // ignore
          }
        }}
        placeholder={`Message in ${activeRoom.name}...`}
        maxLength={1000}
        className="h-12 flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-[#19a7b8] focus:ring-4 focus:ring-[#19a7b8]/15 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#38bdf8] dark:focus:ring-[#38bdf8]/20"
      />

      <button
        type="submit"
        disabled={!draft.trim()}
        className="btn-primary-black flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-xs font-black uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-50 dark:btn-primary-cyan"
      >
        <Send size={16} />
        <span>Send</span>
      </button>
    </form>
  );
}

