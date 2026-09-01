import { X } from 'lucide-react';

export default function ChangePasswordModal({
  open,
  activeRoom,
  newRoomPassword,
  setNewRoomPassword,
  passwordError,
  onClose,
  onSubmit,
}) {
  if (!open || !activeRoom) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#131724]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Change Room Password</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="mt-4 grid gap-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-zinc-300">
              New Password for {activeRoom.name}
            </label>
            <input
              type="text"
              value={newRoomPassword}
              onChange={(e) => setNewRoomPassword(e.target.value)}
              placeholder="Enter 4-40 character password"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
              required
            />
          </div>
          {passwordError && (
            <p className="text-xs font-bold text-red-500">{passwordError}</p>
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
              type="submit"
              className="btn-primary-black rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider dark:btn-primary-cyan"
            >
              Save Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

