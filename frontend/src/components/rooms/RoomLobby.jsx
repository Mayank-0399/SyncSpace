import { ArrowUpRight, Check, MessageCircle, Plus, UsersRound, X } from 'lucide-react';

export default function RoomLobby({
  user,
  rooms,
  incomingRequests = [],
  onSelectRoom,
  onCreateRoom,
  onJoinRoom,
  onHandleRequest,
}) {
  const approvedRooms = rooms.filter((room) => room.status === 'approved');
  const pendingRooms = rooms.filter((room) => room.status !== 'approved');

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 animate-in fade-in duration-300">
      <section className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#131724]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <p className="text-xs font-black uppercase tracking-[0.18em] text-[#157f8f] dark:text-[#8de0ff]">Your Dashboard</p>
            </div>
            <h3 className="mt-1.5 text-2xl font-extrabold text-[#171923] sm:text-3xl dark:text-white">
              Welcome back, {user.name}
            </h3>
            <p className="mt-1.5 max-w-2xl text-sm font-medium leading-relaxed text-slate-500 dark:text-zinc-400">
              Select an active room to chat and split bills, or launch a new private workspace for up to 10 teammates.
            </p>
          </div>
          <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-2">
            <button
              type="button"
              onClick={onCreateRoom}
              className="btn-primary-black flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-black uppercase tracking-wider dark:btn-primary-cyan"
            >
              <Plus size={16} />
              Create Room
            </button>
            <button
              type="button"
              onClick={onJoinRoom}
              className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-black uppercase tracking-wider text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              <UsersRound size={16} />
              Join Room
            </button>
          </div>
        </div>
      </section>

      {/* Incoming requests for admin */}
      {incomingRequests.length > 0 ? (
        <section className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 shadow-sm dark:border-amber-400/30 dark:bg-amber-950/40 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 mb-3">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
            <p className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300">
              Incoming Join Requests ({incomingRequests.length})
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {incomingRequests.map((req) => (
              <div
                key={`${req.roomId}-${req.userId}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-zinc-700 dark:bg-[#131724]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">{req.userName}</p>
                  <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                    Room: <strong className="text-cyan-700 dark:text-cyan-300">{req.roomName}</strong> ({req.roomId})
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onHandleRequest(req.roomId, req.userId, 'approve')}
                    className="flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-black text-white transition hover:bg-emerald-600 shadow-xs"
                    title="Approve request"
                  >
                    <Check size={13} />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => onHandleRequest(req.roomId, req.userId, 'reject')}
                    className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
                    title="Reject request"
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div>
        <p className="mb-3 text-xs font-black uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
          Approved Rooms ({approvedRooms.length})
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {approvedRooms.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center text-sm font-medium text-slate-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
              <MessageCircle size={28} className="mx-auto mb-2 opacity-40" />
              No approved rooms yet. Create a new room or join with a room ID.
            </div>
          ) : (
            approvedRooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room)}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#19a7b8] hover:shadow-lg dark:border-zinc-800 dark:bg-[#131724] dark:hover:border-[#38bdf8]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-base font-extrabold text-[#171923] group-hover:text-[#157f8f] dark:text-white dark:group-hover:text-[#8de0ff]">
                      {room.name}
                    </span>
                    <span className="rounded-full bg-cyan-50 px-2 py-0.5 text-xs font-extrabold text-[#157f8f] dark:bg-[#38bdf8]/15 dark:text-[#8de0ff]">
                      {room.memberCount}/{room.maxMembers}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-slate-500 dark:text-zinc-400">
                    <span>ID: <strong className="text-cyan-700 dark:text-[#38bdf8]">{room.id}</strong></span>
                    {room.password ? (
                      <span>Pass: <strong className="text-amber-700 dark:text-amber-300">{room.password}</strong></span>
                    ) : null}
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-slate-500 dark:border-zinc-800 dark:text-zinc-400">
                  <span>Enter Room</span>
                  <ArrowUpRight size={15} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 text-[#19a7b8] dark:text-[#38bdf8]" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {pendingRooms.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-[#131724]">
          <p className="mb-3 text-xs font-black uppercase tracking-wider text-[#b84d2e] dark:text-coral-300">
            Pending Access Requests ({pendingRooms.length})
          </p>
          <div className="grid gap-2">
            {pendingRooms.map((room) => (
              <div
                key={room.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-100/90 px-4 py-3 text-sm dark:bg-zinc-800/80"
              >
                <span className="min-w-0">
                  <span className="block truncate font-bold text-slate-800 dark:text-zinc-100">{room.name}</span>
                  <span className="font-mono text-xs text-slate-500 dark:text-zinc-400">
                    {room.id} &bull; {room.memberCount}/{room.maxMembers} members
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  {room.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

