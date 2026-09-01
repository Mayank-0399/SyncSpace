import { useMemo, useState } from 'react';
import { Check, Copy, Home, MessageSquare, Plus, ReceiptText, Trash2, UsersRound, X } from 'lucide-react';
import BrandMark from '../common/BrandMark';
import { formatMoney } from '../../utils/formatters';
import { calculateRoomBalances } from '../../utils/splitwise';

export default function RoomsPanel({
  user,
  rooms,
  activeRoom,
  roomDetails,
  onSelectRoom,
  onDeleteRoom,
  onHandleRequest,
  onOpenSplitBill,
  onSettleUp,
}) {
  const [copied, setCopied] = useState(false);

  const copyRoomInfo = () => {
    if (!activeRoom) return;
    const pass = roomDetails?.room?.password || activeRoom?.password || '';
    const text = pass ? `Room ID: ${activeRoom.id} | Password: ${pass}` : activeRoom.id;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const { netTotal, debts } = useMemo(
    () => calculateRoomBalances(roomDetails?.bills, roomDetails?.members, user),
    [roomDetails?.bills, roomDetails?.members, user],
  );

  return (
    <aside className="hidden w-80 shrink-0 flex-col border-r border-slate-200/80 bg-[#10131d] p-4 text-white xl:flex dark:border-zinc-800 dark:bg-[#0c0f17]">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => onSelectRoom(null)}
          className="transition hover:scale-105"
          title="Go to Dashboard Lobby"
        >
          <BrandMark size="md" glowing />
        </button>
        <button
          type="button"
          onClick={() => onSelectRoom(null)}
          className="text-left"
          title="Go to Dashboard Lobby"
        >
          <div className="flex items-center gap-1">
            <span className="text-sm font-black tracking-tight text-white">
              Sync<span className="bg-gradient-to-r from-[#38bdf8] to-[#8de0ff] bg-clip-text text-transparent">Space</span>
            </span>
          </div>
          <p className="text-[11px] font-semibold text-zinc-400">Active Rooms</p>
        </button>
      </div>

      <button
        type="button"
        onClick={() => onSelectRoom(null)}
        className={`mb-3 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-black uppercase tracking-wider transition-all ${
          !activeRoom
            ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/20'
            : 'text-zinc-400 hover:bg-white/6 hover:text-white'
        }`}
      >
        <Home size={14} className={!activeRoom ? 'text-[#8de0ff]' : 'opacity-70'} />
        <span>Dashboard Lobby</span>
      </button>

      {/* Sized-down scrollable rooms list */}
      <div className="mb-3">
        <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-zinc-400">Rooms ({rooms.length})</p>
        <div className="grid max-h-36 gap-1.5 overflow-y-auto pr-1">
          {rooms.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs font-semibold text-zinc-400">
              No rooms yet. Create or join a room.
            </p>
          ) : (
            rooms.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => room.status === 'approved' && onSelectRoom(room)}
                className={`group relative rounded-xl px-3 py-2 text-left transition-all ${
                  activeRoom?.id === room.id
                    ? 'bg-gradient-to-r from-[#8de0ff] to-[#38bdf8] text-[#0f1422] shadow-md shadow-cyan-500/20'
                    : 'bg-white/6 text-zinc-200 hover:bg-white/10 hover:text-white'
                } ${room.status !== 'approved' ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-black">{room.name}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[9px] font-black ${
                      activeRoom?.id === room.id ? 'bg-[#0f1422]/20 text-[#0f1422]' : 'bg-white/10 text-[#8de0ff]'
                    }`}
                  >
                    {room.memberCount}/{room.maxMembers}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[10px] font-bold opacity-80">
                  <span className="font-mono">ID: {room.id}</span>
                  <span className="capitalize">{room.status}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {activeRoom && roomDetails ? (
        <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur overflow-hidden">
          {/* Room credentials overview card */}
          <div className="mb-2.5 rounded-lg border border-white/10 bg-white/5 p-2 text-xs font-mono">
            <div className="flex items-center justify-between text-zinc-300 text-[11px]">
              <span>ID: <strong className="text-cyan-300">{activeRoom.id}</strong></span>
              {roomDetails.room.password ? (
                <span>Pass: <strong className="text-amber-300">{roomDetails.room.password}</strong></span>
              ) : null}
            </div>
          </div>

          {/* Room-Level Splitwise Net Balances Card */}
          <div className="mb-2.5 rounded-xl border border-white/10 bg-white/6 p-2.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400">Your Room Balance</span>
              <span
                className={`font-mono text-xs font-black ${
                  netTotal > 0.001
                    ? 'text-emerald-400'
                    : netTotal < -0.001
                    ? 'text-amber-400'
                    : 'text-cyan-300'
                }`}
              >
                {netTotal > 0.001
                  ? `+${formatMoney(netTotal)}`
                  : netTotal < -0.001
                  ? `-${formatMoney(Math.abs(netTotal))}`
                  : 'Settled'}
              </span>
            </div>

            {debts.length > 0 ? (
              <div className="mt-2 grid gap-1 border-t border-white/10 pt-1.5 max-h-24 overflow-y-auto pr-1">
                {debts.map((item) => {
                  const iOwe = item.net < -0.001;
                  const theyOwe = item.net > 0.001;
                  if (!iOwe && !theyOwe) return null;
                  return (
                    <div key={item.userId} className="flex items-center justify-between text-[11px]">
                      <span className="truncate text-zinc-300">
                        {iOwe ? (
                          <>You owe <strong className="text-amber-300">{item.name}</strong></>
                        ) : (
                          <><strong className="text-emerald-300">{item.name}</strong> owes you</>
                        )}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`font-mono font-bold ${iOwe ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {formatMoney(Math.abs(item.net))}
                        </span>
                        {iOwe && (
                          <button
                            type="button"
                            onClick={() => onSettleUp(item.userId, Math.abs(item.net), item.name)}
                            className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-300 hover:bg-amber-500/30"
                            title={`Settle ${formatMoney(Math.abs(item.net))} with ${item.name}`}
                          >
                            Pay
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-1 text-[10px] text-zinc-400">All debts in this room are settled up.</p>
            )}
          </div>

          {/* Room Members Section */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <UsersRound size={14} className="text-[#8de0ff]" />
              <p className="text-[11px] font-black uppercase tracking-wider text-zinc-300">Members ({roomDetails.members.length})</p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={copyRoomInfo}
                className="grid h-6 w-6 place-items-center rounded-lg bg-white/10 text-zinc-300 transition hover:bg-white/20 hover:text-white"
                title="Copy Room Credentials"
              >
                {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              </button>
              {roomDetails.room.role === 'admin' ? (
                <button
                  type="button"
                  onClick={() => onDeleteRoom(activeRoom.id)}
                  className="grid h-6 w-6 place-items-center rounded-lg bg-red-400/15 text-red-200 transition hover:bg-red-400/30"
                  title="Delete room"
                >
                  <Trash2 size={12} />
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid max-h-20 gap-1 overflow-y-auto pr-1 mb-2.5">
            {roomDetails.members.map((member) => (
              <div key={member.id} className="flex items-center justify-between rounded-lg bg-white/6 px-2.5 py-1 text-xs">
                <div>
                  <p className="font-bold text-white text-[11px]">{member.name}</p>
                  <p className="text-[9px] font-medium text-zinc-400 capitalize">
                    {member.role} &bull; {member.status}
                  </p>
                </div>
                {roomDetails.room.role === 'admin' && member.status === 'pending' ? (
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => onHandleRequest(member.id, 'approve')}
                      className="grid h-5 w-5 place-items-center rounded-md bg-emerald-400/20 text-emerald-300 transition hover:bg-emerald-400/40"
                      title="Approve"
                    >
                      <Check size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onHandleRequest(member.id, 'reject')}
                      className="grid h-5 w-5 place-items-center rounded-md bg-red-400/20 text-red-300 transition hover:bg-red-400/40"
                      title="Reject"
                    >
                      <X size={11} />
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          {/* Splits & Expenses Section with Plus Sign */}
          <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 pt-2.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ReceiptText size={14} className="text-[#8de0ff]" />
                <p className="text-[11px] font-black uppercase tracking-wider text-zinc-300">Splits & Expenses</p>
              </div>
              <button
                type="button"
                onClick={onOpenSplitBill}
                className="flex items-center gap-1 rounded-lg bg-[#38bdf8] px-2 py-1 text-[10px] font-black uppercase tracking-wider text-[#0c0f17] shadow-sm transition hover:bg-[#8de0ff] active:scale-95"
                title="Split a new bill with room members"
              >
                <Plus size={13} strokeWidth={3} />
                <span>Split</span>
              </button>
            </div>

            <div className="grid max-h-48 flex-1 gap-2 overflow-y-auto pr-1">
              {roomDetails.bills.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-white/5 p-3 text-center">
                  <ReceiptText size={18} className="mx-auto mb-1 text-zinc-500 opacity-60" />
                  <p className="text-[11px] font-medium text-zinc-400">No split bills yet</p>
                  <button
                    type="button"
                    onClick={onOpenSplitBill}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-black text-[#8de0ff] transition hover:bg-white/15"
                  >
                    <Plus size={12} />
                    Split a Bill
                  </button>
                </div>
              ) : (
                roomDetails.bills.map((bill) => {
                  const isCreator = bill.createdById === user.id;
                  const myShareObj = (bill.shares || []).find((s) => s.userId === user.id);
                  const myShareAmount = myShareObj ? Number(myShareObj.share || 0) : 0;
                  const myPaidAmount = myShareObj ? Number(myShareObj.paid || 0) : 0;
                  const myRemaining = Math.max(0, myShareAmount - myPaidAmount);

                  return (
                    <div key={bill.id} className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-black text-white truncate">{bill.title}</p>
                        <span className="font-mono text-xs font-bold text-[#8de0ff] shrink-0">{formatMoney(bill.total)}</span>
                      </div>
                      <p className="mt-0.5 text-[9px] text-zinc-400">
                        Paid by <strong className="text-zinc-300">{isCreator ? 'You' : bill.createdBy}</strong>
                      </p>

                      {/* Personalized share callout */}
                      <div className="mt-1.5 flex items-center justify-between rounded-lg bg-black/25 px-2 py-1 text-[10px]">
                        {isCreator ? (
                          <span className="text-emerald-300 font-semibold truncate">
                            You lent {formatMoney(bill.total - myShareAmount)}
                          </span>
                        ) : myShareObj ? (
                          myRemaining > 0 ? (
                            <>
                              <span className="text-amber-300 font-semibold truncate">
                                You owe {formatMoney(myRemaining)}
                              </span>
                              <button
                                type="button"
                                onClick={() => onSettleUp(bill.createdById, myRemaining, bill.createdBy, bill.id)}
                                className="rounded bg-amber-500/30 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200 hover:bg-amber-500/40"
                              >
                                Pay
                              </button>
                            </>
                          ) : (
                            <span className="text-emerald-300 font-semibold flex items-center gap-1">
                              <Check size={11} /> Settled
                            </span>
                          )
                        ) : (
                          <span className="text-zinc-400">Not involved</span>
                        )}
                      </div>

                      <div className="mt-1.5 grid gap-0.5 border-t border-white/5 pt-1">
                        {bill.shares.map((share) => {
                          const shareUnpaid = Math.max(0, Number(share.share || 0) - Number(share.paid || 0));
                          return (
                            <div key={share.userId} className="flex items-center justify-between text-[10px] text-zinc-300">
                              <span className="truncate">{share.name}:</span>
                              <span className="font-mono text-zinc-200">
                                {formatMoney(share.share)}
                                {shareUnpaid <= 0 && share.userId !== bill.createdById ? (
                                  <span className="ml-1 text-[9px] text-emerald-400 font-bold">(Paid)</span>
                                ) : null}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-center">
          <MessageSquare size={22} className="mx-auto mb-1.5 text-[#8de0ff] opacity-70" />
          <p className="text-xs font-bold text-white">Select a Room</p>
          <p className="mt-1 text-[10px] text-zinc-400 leading-relaxed">
            Choose a private room above to chat and split bills with your group.
          </p>
        </div>
      )}
    </aside>
  );
}

