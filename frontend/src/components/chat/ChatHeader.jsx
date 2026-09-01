import {
  Check,
  CircleDollarSign,
  Copy,
  Eye,
  EyeOff,
  Home,
  LogOut,
  MessageCircle,
  Plus,
  ReceiptText,
  Share2,
  UsersRound,
} from 'lucide-react';
import ThemeToggle from '../common/ThemeToggle';

export default function ChatHeader({
  activeRoom,
  rooms,
  onlineLabel,
  roomDetails,
  showPassword,
  setShowPassword,
  activeRoomPassword,
  copiedField,
  copyText,
  copyRoomInvite,
  setNewRoomPassword,
  setEditingPassword,
  openPlusMenu,
  loadRoom,
  hasDebtsToPay,
  darkMode,
  onToggleTheme,
  onLogout,
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-5 py-3.5 backdrop-blur dark:border-zinc-800 dark:bg-[#131724]/95">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => loadRoom(null)}
          className={`grid h-11 w-11 place-items-center rounded-xl transition ${
            activeRoom
              ? 'bg-cyan-500/15 text-[#157f8f] hover:scale-105 hover:bg-cyan-500/25 active:scale-95 dark:bg-cyan-500/20 dark:text-[#8de0ff]'
              : 'bg-cyan-50 text-[#157f8f] dark:bg-cyan-500/15 dark:text-[#8de0ff]'
          }`}
          title={activeRoom ? 'Click to return to Home Lobby' : 'Workspace Lobby'}
        >
          {activeRoom ? <Home size={20} /> : <MessageCircle size={22} />}
        </button>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-[#157f8f] dark:text-[#8de0ff]">
              {activeRoom ? 'Live Room' : 'Workspace Lobby'}
            </p>
            <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {onlineLabel}
            </span>
          </div>
          <h2 className="text-lg font-extrabold tracking-tight dark:text-white">
            {activeRoom ? `${activeRoom.name}` : 'Workspace Lobby'}
          </h2>
          {activeRoom ? (
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {/* Room ID Badge with Copy */}
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs shadow-xs dark:border-zinc-700 dark:bg-zinc-800/90">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">ID:</span>
                <strong className="font-bold text-cyan-700 select-all dark:text-[#38bdf8]">{activeRoom.id}</strong>
                <button
                  type="button"
                  onClick={() => copyText(activeRoom.id, 'id')}
                  className="ml-0.5 grid h-5 w-5 place-items-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-cyan-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-cyan-300"
                  title="Copy Room ID"
                >
                  {copiedField === 'id' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                </button>
              </div>

              {/* Room Password Badge with Copy & Show/Hide */}
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs shadow-xs dark:border-zinc-700 dark:bg-zinc-800/90">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-zinc-500">Pass:</span>
                <strong className="font-bold text-amber-700 select-all dark:text-amber-300">
                  {showPassword ? (activeRoomPassword || '••••••••') : '••••••••'}
                </strong>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="grid h-5 w-5 place-items-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                </button>
                {activeRoomPassword ? (
                  <button
                    type="button"
                    onClick={() => copyText(activeRoomPassword, 'pass')}
                    className="grid h-5 w-5 place-items-center rounded-md text-slate-400 hover:bg-slate-200 hover:text-amber-700 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-amber-300"
                    title="Copy Room Password"
                  >
                    {copiedField === 'pass' ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                  </button>
                ) : null}
                {roomDetails?.room?.role === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNewRoomPassword(activeRoomPassword);
                      setEditingPassword(true);
                    }}
                    className="ml-0.5 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-700 transition hover:bg-amber-500/20 dark:bg-amber-400/15 dark:text-amber-300"
                    title="Change room password"
                  >
                    Edit
                  </button>
                ) : null}
              </div>

              {/* Quick Share Invite Button */}
              <button
                type="button"
                onClick={copyRoomInvite}
                className="inline-flex h-7 items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-50 px-3 text-xs font-black uppercase tracking-wider text-[#157f8f] transition hover:bg-cyan-100 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:text-[#8de0ff] dark:hover:bg-cyan-500/20"
                title="Copy invitation message to clipboard"
              >
                {copiedField === 'invite' ? (
                  <>
                    <Check size={12} className="text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Invite Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 size={12} />
                    <span>Copy Invite</span>
                  </>
                )}
              </button>

              {/* Split Bill Shortcut Button */}
              <button
                type="button"
                onClick={() => openPlusMenu('split-bill')}
                className="inline-flex h-7 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-50 px-3 text-xs font-black uppercase tracking-wider text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                title="Split a bill with room members"
              >
                <Plus size={12} />
                <ReceiptText size={12} />
                <span>Split Bill</span>
              </button>

              {/* Settle Debt Shortcut Button - only visible if you owe money */}
              {hasDebtsToPay ? (
                <button
                  type="button"
                  onClick={() => openPlusMenu('settle-debt')}
                  className="inline-flex h-7 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-50 px-3 text-xs font-black uppercase tracking-wider text-amber-700 transition hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 animate-in fade-in"
                  title="Settle up debt with a room member"
                >
                  <CircleDollarSign size={12} />
                  <span>Settle Up</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile Room Select */}
      <select
        value={activeRoom?.id || 'shared'}
        onChange={(event) => {
          const room = rooms.find((item) => item.id === event.target.value);
          loadRoom(room || null);
        }}
        className="h-11 min-w-44 rounded-xl border border-slate-200 bg-white px-3 text-xs font-black text-slate-700 shadow-sm outline-none xl:hidden dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
      >
        <option value="shared">Workspace Lobby</option>
        {rooms
          .filter((room) => room.status === 'approved')
          .map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
      </select>

      {/* Header Action Controls */}
      <div className="flex items-center gap-2">
        {activeRoom ? (
          <button
            type="button"
            onClick={() => loadRoom(null)}
            className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-black uppercase tracking-wider text-slate-700 shadow-sm transition hover:border-[#19a7b8] hover:bg-cyan-50 hover:text-[#157f8f] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-[#38bdf8] dark:hover:bg-cyan-950/30 dark:hover:text-[#8de0ff]"
            title="Return to Workspace Lobby"
          >
            <Home size={16} />
            <span>Home</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => openPlusMenu('create-room')}
              className="btn-primary-black hidden h-11 items-center gap-2 rounded-xl px-4 text-xs font-black uppercase tracking-wider sm:flex dark:btn-primary-cyan"
            >
              <Plus size={16} />
              Create Room
            </button>
            <button
              type="button"
              onClick={() => openPlusMenu('join-room')}
              className="hidden h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-black uppercase tracking-wider text-slate-700 shadow-sm transition hover:bg-slate-50 sm:flex dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <UsersRound size={16} />
              Join Room
            </button>
            <button
              type="button"
              onClick={() => openPlusMenu('create-room')}
              className="btn-primary-black grid h-11 w-11 place-items-center rounded-xl sm:hidden dark:btn-primary-cyan"
              title="Add Room"
            >
              <Plus size={18} />
            </button>
          </>
        )}

        <ThemeToggle darkMode={darkMode} onToggle={onToggleTheme} />

        <button
          type="button"
          onClick={onLogout}
          className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-black uppercase tracking-wider text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          title="Log out"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}

