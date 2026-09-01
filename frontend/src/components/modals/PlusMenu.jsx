import { useEffect, useMemo, useState } from 'react';
import { Check, CircleDollarSign, Plus, X } from 'lucide-react';
import { apiFetch } from '../../api';
import { ROOM_SIZE_OPTIONS } from '../../utils/constants';
import { formatMoney } from '../../utils/formatters';
import { calculateRoomBalances } from '../../utils/splitwise';
import Field from '../common/Field';

export default function PlusMenu({
  open,
  initialMode,
  onClose,
  user,
  activeRoom,
  roomDetails,
  onRoomCreated,
  onRoomsChanged,
  onRoomLoaded,
  wallet,
}) {
  const [mode, setMode] = useState(initialMode || 'create-room');
  const [message, setMessage] = useState('');
  const [roomForm, setRoomForm] = useState({ name: '', password: '', maxMembers: '4' });
  const [joinForm, setJoinForm] = useState({ roomId: '', password: '' });
  const [billForm, setBillForm] = useState({ title: '', total: '', includeSelf: true, participantIds: [] });
  const [settleForm, setSettleForm] = useState({ toUserId: '', amount: '' });
  const [loading, setLoading] = useState(false);
  const approvedMembers = useMemo(() => (roomDetails?.members || []).filter((member) => member.status === 'approved'), [roomDetails]);

  const { debts } = useMemo(
    () => calculateRoomBalances(roomDetails?.bills, roomDetails?.members, user),
    [roomDetails?.bills, roomDetails?.members, user],
  );

  const hasDebtsToPay = useMemo(() => debts.some((d) => d.net < -0.001), [debts]);

  useEffect(() => {
    if (open) {
      const targetMode = initialMode === 'settle-debt' && !hasDebtsToPay ? 'split-bill' : (initialMode || 'create-room');
      setMode(targetMode);
      setMessage('');
      if (targetMode === 'settle-debt') {
        const firstOwed = debts.find((d) => d.net < -0.001);
        if (firstOwed) {
          setSettleForm({ toUserId: firstOwed.userId, amount: Math.abs(firstOwed.net).toFixed(2) });
        } else {
          setSettleForm({ toUserId: '', amount: '' });
        }
      }
    }
  }, [open, initialMode, debts, hasDebtsToPay]);

  useEffect(() => {
    if (!open || mode !== 'split-bill') return;
    setBillForm((current) => ({
      ...current,
      participantIds: approvedMembers.map((member) => member.id),
    }));
  }, [open, mode, approvedMembers]);

  if (!open) return null;

  const inputClass =
    'h-11 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-950 outline-none placeholder:text-slate-400 focus:border-[#19a7b8] focus:ring-4 focus:ring-[#19a7b8]/15 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#38bdf8] dark:focus:ring-[#38bdf8]/20';

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (mode === 'create-room') {
        const createdPassword = roomForm.password;
        const data = await apiFetch('/api/rooms', {
          method: 'POST',
          body: JSON.stringify({ ...roomForm, maxMembers: Number(roomForm.maxMembers) }),
        });
        onRoomCreated({ id: data.room.id, name: data.room.name, password: createdPassword });
        setMessage(`${data.message} Room ID: ${data.room.id}.`);
        setRoomForm({ name: '', password: '', maxMembers: '4' });
        await onRoomsChanged(data.room.id);
      }

      if (mode === 'join-room') {
        const data = await apiFetch('/api/rooms/join', {
          method: 'POST',
          body: JSON.stringify(joinForm),
        });
        setMessage(data.message);
        setJoinForm({ roomId: '', password: '' });
        await onRoomsChanged(data.room?.id || data.id || undefined);
        onClose();
      }

      if (mode === 'split-bill') {
        if (!activeRoom) throw new Error('Choose a private room first.');
        const data = await apiFetch(`/api/rooms/${activeRoom.id}/bills`, {
          method: 'POST',
          body: JSON.stringify(billForm),
        });
        setMessage(data.message);
        setBillForm({ title: '', total: '', includeSelf: true, participantIds: approvedMembers.map((member) => member.id) });
        await onRoomLoaded(activeRoom.id);
      }

      if (mode === 'settle-debt') {
        if (!activeRoom) throw new Error('Choose a private room first.');
        if (!settleForm.toUserId) throw new Error('Select a member to settle with.');
        if (!settleForm.amount || Number(settleForm.amount) <= 0) throw new Error('Enter a valid settlement amount.');
        const data = await apiFetch(`/api/rooms/${activeRoom.id}/settle`, {
          method: 'POST',
          body: JSON.stringify({
            toUserId: settleForm.toUserId,
            amount: settleForm.amount,
          }),
        });
        setMessage(data.message);
        setSettleForm({ toUserId: '', amount: '' });
        await onRoomLoaded(activeRoom.id);
        onClose();
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  const setIncludeSelf = (includeSelf) => {
    setBillForm((current) => {
      const withoutSelf = current.participantIds.filter((id) => id !== user.id);
      return {
        ...current,
        includeSelf,
        participantIds: includeSelf ? [...new Set([user.id, ...withoutSelf])] : withoutSelf,
      };
    });
  };

  const toggleParticipant = (userId) => {
    setBillForm((current) => {
      const selected = current.participantIds.includes(userId)
        ? current.participantIds.filter((id) => id !== userId)
        : [...current.participantIds, userId];

      return {
        ...current,
        includeSelf: userId === user.id ? selected.includes(user.id) : current.includeSelf,
        participantIds: selected,
      };
    });
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl transition-colors duration-200 dark:border-zinc-800 dark:bg-[#131724]"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-[#157f8f] dark:text-[#8de0ff]">Quick Actions</p>
            <h3 className="text-2xl font-extrabold text-[#171923] dark:text-white">
              {mode === 'settle-debt' ? 'Settle Debt' : 'Room Actions'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <X size={18} />
          </button>
        </div>

        <div className={`mb-5 grid ${hasDebtsToPay ? 'grid-cols-4' : 'grid-cols-3'} gap-1 rounded-xl bg-slate-100 p-1 dark:bg-zinc-900/90`}>
          {[
            ['create-room', 'Create'],
            ['join-room', 'Join'],
            ['split-bill', 'Split'],
            ...(hasDebtsToPay ? [['settle-debt', 'Settle']] : []),
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setMode(value);
                setMessage('');
              }}
              className={`rounded-lg px-2.5 py-2 text-xs font-black uppercase tracking-wider transition-all ${
                mode === value
                  ? 'bg-white text-slate-950 shadow-sm dark:bg-zinc-700 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid gap-3.5">
          {mode === 'create-room' && (
            <>
              <Field label="Room Name">
                <input
                  className={inputClass}
                  value={roomForm.name}
                  onChange={(event) => setRoomForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="e.g. Goa Trip, Dev Squad"
                  required
                />
              </Field>
              <Field label="Password">
                <input
                  className={inputClass}
                  type="password"
                  value={roomForm.password}
                  onChange={(event) => setRoomForm((current) => ({ ...current, password: event.target.value }))}
                  placeholder="Private password"
                  required
                />
              </Field>
              <Field label="Room Size">
                <select
                  className={inputClass}
                  value={roomForm.maxMembers}
                  onChange={(event) => setRoomForm((current) => ({ ...current, maxMembers: event.target.value }))}
                >
                  {ROOM_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size} people maximum
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}

          {mode === 'join-room' && (
            <>
              <Field label="Room ID">
                <input
                  className={`${inputClass} font-mono uppercase tracking-widest`}
                  value={joinForm.roomId}
                  onChange={(event) => setJoinForm((current) => ({ ...current, roomId: event.target.value.toUpperCase() }))}
                  placeholder="e.g. A1B2C3D4"
                  required
                />
              </Field>
              <Field label="Password">
                <input
                  className={inputClass}
                  type="password"
                  value={joinForm.password}
                  onChange={(event) => setJoinForm((current) => ({ ...current, password: event.target.value }))}
                  placeholder="Room password"
                  required
                />
              </Field>
            </>
          )}

          {mode === 'split-bill' && (
            <>
              <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-3 text-xs font-semibold text-cyan-800 dark:text-cyan-200">
                {activeRoom ? `Splitting inside ${activeRoom.name} (${activeRoom.id})` : 'Select a private room first before splitting.'}
              </div>
              <Field label="Bill Title">
                <input
                  className={inputClass}
                  value={billForm.title}
                  onChange={(event) => setBillForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="e.g. Dinner, Uber, Groceries"
                  required
                />
              </Field>
              <Field label="Total Amount (Rs.)">
                <input
                  className={`${inputClass} font-mono`}
                  type="number"
                  min="0"
                  step="0.01"
                  value={billForm.total}
                  onChange={(event) => setBillForm((current) => ({ ...current, total: event.target.value }))}
                  placeholder="0.00"
                  required
                />
              </Field>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/80">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">Split Between</p>
                    <p className="text-xs font-extrabold text-[#171923] dark:text-white">{billForm.participantIds.length || 0} selected</p>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-600 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={billForm.includeSelf}
                      onChange={(event) => setIncludeSelf(event.target.checked)}
                      className="h-4 w-4 rounded accent-[#19a7b8] dark:accent-[#38bdf8]"
                    />
                    Include me
                  </label>
                </div>
                <div className="grid max-h-36 gap-1.5 overflow-y-auto pr-1">
                  {approvedMembers.length === 0 ? (
                    <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Approved room members will appear here.</p>
                  ) : (
                    approvedMembers.map((member) => {
                      const isSelf = member.id === user.id;
                      return (
                        <label
                          key={member.id}
                          className="flex cursor-pointer items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:bg-[#181d2c] dark:text-zinc-200 dark:hover:bg-[#20273a]"
                        >
                          <span className="truncate">
                            {member.name} {isSelf ? '(you)' : ''}
                          </span>
                          <input
                            type="checkbox"
                            checked={billForm.participantIds.includes(member.id)}
                            onChange={() => toggleParticipant(member.id)}
                            className="h-4 w-4 rounded accent-[#19a7b8] dark:accent-[#38bdf8]"
                          />
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}

          {mode === 'settle-debt' && (
            <>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs font-semibold text-amber-900 dark:text-amber-300">
                {activeRoom ? `Settle debt inside ${activeRoom.name}` : 'Select a private room first to settle debt.'}
              </div>

              {/* Quick debt selector chips */}
              {debts.filter((d) => d.net < -0.001).length > 0 && (
                <div>
                  <p className="mb-1 text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    Suggested Settlements:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {debts
                      .filter((d) => d.net < -0.001)
                      .map((d) => (
                        <button
                          key={d.userId}
                          type="button"
                          onClick={() => setSettleForm({ toUserId: d.userId, amount: Math.abs(d.net).toFixed(2) })}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                            settleForm.toUserId === d.userId
                              ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                              : 'border-amber-400/30 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200'
                          }`}
                        >
                          Pay {d.name} {formatMoney(Math.abs(d.net))}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              <Field label="Pay To (Room Member)">
                <select
                  className={inputClass}
                  value={settleForm.toUserId}
                  onChange={(event) => {
                    const selectedId = event.target.value;
                    const debtObj = debts.find((d) => d.userId === selectedId && d.net < -0.001);
                    const autoAmount = debtObj ? Math.abs(debtObj.net).toFixed(2) : '';
                    setSettleForm({ toUserId: selectedId, amount: autoAmount });
                  }}
                  required
                >
                  <option value="">Choose member you owe...</option>
                  {approvedMembers
                    .filter((m) => m.id !== user.id)
                    .map((m) => {
                      const debtObj = debts.find((d) => d.userId === m.id);
                      const owedAmount = debtObj && debtObj.net < -0.001 ? Math.abs(debtObj.net) : 0;
                      return (
                        <option key={m.id} value={m.id}>
                          {m.name} {owedAmount > 0 ? `— (You owe ${formatMoney(owedAmount)})` : `— (All Settled)`}
                        </option>
                      );
                    })}
                </select>
              </Field>

              {/* Live helper display of how much you owe the selected person */}
              {(() => {
                const selectedDebt = debts.find((d) => d.userId === settleForm.toUserId);
                if (selectedDebt && selectedDebt.net < -0.001) {
                  return (
                    <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center justify-between animate-in fade-in duration-150">
                      <span>Outstanding debt with <strong>{selectedDebt.name}</strong>:</span>
                      <span className="font-mono text-sm font-black text-amber-700 dark:text-amber-300">{formatMoney(Math.abs(selectedDebt.net))}</span>
                    </div>
                  );
                }
                if (settleForm.toUserId) {
                  return (
                    <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 animate-in fade-in duration-150">
                      <Check size={14} />
                      <span>You don't owe any money to this member.</span>
                    </div>
                  );
                }
                return null;
              })()}

              <Field label="Amount to Pay (Rs.)">
                <input
                  className={`${inputClass} font-mono`}
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={settleForm.amount}
                  onChange={(event) => setSettleForm((current) => ({ ...current, amount: event.target.value }))}
                  placeholder="0.00"
                  required
                />
              </Field>

              {wallet && (
                <div className="flex items-center justify-between px-1 text-xs font-bold text-slate-500 dark:text-zinc-400">
                  <span>Wallet Balance:</span>
                  <span className="font-mono text-slate-800 dark:text-zinc-200">{formatMoney(wallet.balance)}</span>
                </div>
              )}
            </>
          )}
        </div>

        <p className="min-h-6 pt-2 text-xs font-bold text-[#b84d2e] dark:text-coral-300">{message}</p>
        <button
          type="submit"
          disabled={loading}
          className="btn-primary-black mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-xs font-black uppercase tracking-wider disabled:opacity-60 dark:btn-primary-cyan"
        >
          {mode === 'settle-debt' ? <CircleDollarSign size={16} /> : <Plus size={16} />}
          {loading
            ? 'Working...'
            : mode === 'settle-debt'
            ? 'Pay & Settle via Wallet'
            : mode === 'split-bill'
            ? 'Create split'
            : mode === 'join-room'
            ? 'Request access'
            : 'Create room'}
        </button>
      </form>
    </div>
  );
}

