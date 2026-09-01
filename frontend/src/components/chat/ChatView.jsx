import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Check, UsersRound, X } from 'lucide-react';
import { apiFetch } from '../../api';
import { TOKEN_KEY, API_URL } from '../../utils/constants';
import { formatMoney } from '../../utils/formatters';
import { calculateRoomBalances } from '../../utils/splitwise';
import { useRoomMessages } from '../../hooks/useRoomMessages';

import WalletPanel from '../wallet/WalletPanel';
import RoomLobby from '../rooms/RoomLobby';
import RoomsPanel from '../rooms/RoomsPanel';
import SplitwiseStatusBanner from '../rooms/SplitwiseStatusBanner';
import ChatHeader from './ChatHeader';
import ChatMessageItem from './ChatMessageItem';
import ChatInput from './ChatInput';
import PlusMenu from '../modals/PlusMenu';
import ChangePasswordModal from '../modals/ChangePasswordModal';
import SettleModal from '../modals/SettleModal';

export default function ChatView({ user, onLogout, darkMode, onToggleTheme }) {
  const [messages, setMessages] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [roomDetails, setRoomDetails] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimerRef = useRef(null);
  const [wallet, setWallet] = useState({ balance: 0, transfers: [] });
  const [draft, setDraft] = useState('');
  const [plusOpen, setPlusOpen] = useState(false);
  const [plusMode, setPlusMode] = useState('create-room');
  const [createdRoomCredentials, setCreatedRoomCredentials] = useState(null);
  const socketRef = useRef(null);
  const scrollerRef = useRef(null);
  const audioRef = useRef(null);

  // Paginated and cached room messages manager
  const {
    messages: roomMessages,
    hasMore: hasMoreMessages,
    loadingOlder,
    setInitialMessages,
    fetchOlderMessages,
    appendMessage,
    resetMessages,
  } = useRoomMessages();

  const [copiedField, setCopiedField] = useState(null);
  const [showPassword, setShowPassword] = useState(true);
  const [editingPassword, setEditingPassword] = useState(false);
  const [newRoomPassword, setNewRoomPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [toastRequest, setToastRequest] = useState(null);
  const [settleTarget, setSettleTarget] = useState(null);
  const [settleLoading, setSettleLoading] = useState(false);

  const copyText = (text, field) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const copyRoomInvite = () => {
    if (!activeRoom) return;
    const pass =
      roomDetails?.room?.password ||
      activeRoom?.password ||
      (createdRoomCredentials?.id === activeRoom.id ? createdRoomCredentials.password : '');
    const text = `Sync Space Room Invite:\nRoom Name: ${activeRoom.name}\nRoom ID: ${activeRoom.id}${
      pass ? `\nPassword: ${pass}` : ''
    }`;
    navigator.clipboard.writeText(text);
    setCopiedField('invite');
    setTimeout(() => setCopiedField(null), 2000);
  };

  const activeRoomPassword =
    roomDetails?.room?.password ||
    activeRoom?.password ||
    (createdRoomCredentials?.id === activeRoom?.id ? createdRoomCredentials?.password : null) ||
    '';

  const onlineLabel = useMemo(() => `${onlineUsers.length} online`, [onlineUsers]);
  const visibleMessages = activeRoom ? roomMessages : [];
  const pendingMembers = useMemo(
    () => (roomDetails?.members || []).filter((m) => m.status === 'pending'),
    [roomDetails],
  );

  useEffect(() => {
    audioRef.current = new Audio('/ting.mp3');
  }, []);

  const refreshWallet = async (direction = 'all', search = '') => {
    const query = new URLSearchParams({ direction, search });
    const data = await apiFetch(`/api/wallet?${query.toString()}`);
    setWallet(data);
  };

  const loadRoom = async (room) => {
    if (!room) {
      setActiveRoom(null);
      setRoomDetails(null);
      resetMessages();
      return;
    }

    const data = await apiFetch(`/api/rooms/${room.id}`);
    const updatedRoom = { ...room, ...(data.room || {}) };
    setActiveRoom(updatedRoom);
    setRoomDetails(data);
    setInitialMessages(data.messages || []);
    socketRef.current?.emit('join-room-channel', room.id);

    setTimeout(() => {
      scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: 'auto' });
    }, 60);
  };

  const refreshRooms = async (selectRoomId) => {
    const data = await apiFetch('/api/rooms');
    const nextRooms = data.rooms || [];
    setRooms(nextRooms);
    setIncomingRequests(data.incomingRequests || []);
    const selected = selectRoomId ? nextRooms.find((room) => room.id === selectRoomId) : null;
    if (selected?.status === 'approved') await loadRoom(selected);
  };

  const reloadActiveRoom = async (roomId = activeRoom?.id) => {
    if (!roomId) return;
    const room = rooms.find((item) => item.id === roomId) || activeRoom;
    await loadRoom(room);
  };

  const handleUpdatePassword = async (event) => {
    event.preventDefault();
    if (!activeRoom || !newRoomPassword.trim()) return;
    try {
      setPasswordError('');
      const data = await apiFetch(`/api/rooms/${activeRoom.id}/password`, {
        method: 'PUT',
        body: JSON.stringify({ password: newRoomPassword.trim() }),
      });
      setActiveRoom((cur) => ({ ...cur, password: data.password }));
      setRoomDetails((cur) => (cur ? { ...cur, room: { ...(cur.room || {}), password: data.password } } : cur));
      setEditingPassword(false);
      setNewRoomPassword('');
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password');
    }
  };

  useEffect(() => {
    refreshWallet().catch(() => {});
    refreshRooms().catch(() => {});
  }, []);

  useEffect(() => {
    const socket = io(API_URL || undefined, {
      auth: { token: localStorage.getItem(TOKEN_KEY) },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 3000,
    });

    socketRef.current = socket;

    socket.on('online-users', setOnlineUsers);
    socket.on('user-joined', (name) => {
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), type: 'system', message: `${name} joined Sync Space` },
      ]);
    });
    socket.on('receive', (data) => {
      setMessages((current) => [...current, data]);
      audioRef.current?.play().catch(() => {});
    });
    socket.on('room-receive', (data) => {
      appendMessage(data);
      audioRef.current?.play().catch(() => {});
    });
    socket.on('room-error', (data) => {
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), type: 'system', message: data.message || 'Room error occurred' },
      ]);
    });
    socket.on('room-password-updated', ({ roomId, password }) => {
      setRooms((current) => current.map((r) => (r.id === roomId ? { ...r, password } : r)));
      setActiveRoom((current) => (current?.id === roomId ? { ...current, password } : current));
      setRoomDetails((current) => {
        if (!current?.room || current.room.id !== roomId) return current;
        return { ...current, room: { ...current.room, password } };
      });
    });
    socket.on('room-typing', ({ roomId, name }) => {
      setTypingUsers((current) => {
        if (!name || current.includes(name)) return current;
        return [...current, name];
      });
    });
    socket.on('room-stop-typing', ({ roomId, name }) => {
      setTypingUsers((current) => current.filter((n) => n !== name));
    });
    socket.on('room-requested', (data) => {
      refreshRooms().catch(() => {});
      if (activeRoom) {
        reloadActiveRoom().catch(() => {});
      }
      audioRef.current?.play().catch(() => {});
      if (data?.user?.name) {
        setToastRequest(data);
        setTimeout(() => setToastRequest(null), 10000);
      }
    });
    socket.on('room-members-updated', ({ roomId }) => {
      if (activeRoom?.id === roomId) {
        reloadActiveRoom().catch(() => {});
      }
      refreshRooms().catch(() => {});
    });
    socket.on('room-request-updated', ({ roomId, status }) => {
      refreshRooms(status === 'approved' ? roomId : undefined).catch(() => {});
    });
    socket.on('room-deleted', ({ roomId }) => {
      setRooms((current) => current.filter((room) => room.id !== roomId));
      setActiveRoom((current) => {
        if (current?.id !== roomId) return current;
        setRoomDetails(null);
        resetMessages();
        return null;
      });
    });
    socket.on('bill-created', (data) => {
      if (data?.type === 'settlement') {
        setMessages((current) => [
          ...current,
          {
            id: crypto.randomUUID(),
            type: 'system',
            message: `💸 ${data.fromName} paid ${formatMoney(data.amount)} to ${data.toName} to settle up!`,
          },
        ]);
        audioRef.current?.play().catch(() => {});
      }
      reloadActiveRoom().catch(() => {});
      refreshWallet().catch(() => {});
    });
    socket.on('payment-received', (payment) => {
      setWallet((current) => ({
        balance: payment.balance,
        transfers: [
          {
            id: payment.id,
            amount: payment.amount,
            note: payment.note,
            createdAt: payment.createdAt,
            direction: payment.direction,
            otherUser: payment.otherUser,
          },
          ...current.transfers.filter((transfer) => transfer.id !== payment.id),
        ].slice(0, 10),
      }));
      setMessages((current) => [
        ...current,
        {
          id: `payment-${payment.id}-${payment.direction}`,
          type: 'payment',
          ...payment,
        },
      ]);
      audioRef.current?.play().catch(() => {});
    });
    socket.on('left', (name) => {
      setMessages((current) => [...current, { id: crypto.randomUUID(), type: 'system', message: `${name} left Sync Space` }]);
    });
    socket.on('connect_error', (error) => {
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), type: 'system', message: error.message || 'Connection failed' },
      ]);
    });

    return () => socket.disconnect();
  }, [activeRoom]);

  // Smooth autoscroll only when new messages are added and user is near bottom
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const isNearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 160;
    if (isNearBottom) {
      scroller.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, roomMessages, typingUsers]);

  const handleChatScroll = (event) => {
    const element = event.currentTarget;
    if (element.scrollTop < 80 && hasMoreMessages && !loadingOlder && activeRoom?.id) {
      fetchOlderMessages(activeRoom.id, element);
    }
  };

  const sendMessage = (event) => {
    event.preventDefault();
    const message = draft.trim();

    if (!activeRoom || !message || !socketRef.current?.connected) return;

    const optimistic = {
      id: crypto.randomUUID(),
      userId: user.id,
      name: user.name,
      message,
      createdAt: new Date().toISOString(),
    };

    appendMessage(optimistic);
    socketRef.current.emit('room-send', { roomId: activeRoom.id, message });
    setDraft('');
  };

  const deleteRoom = async (roomId) => {
    await apiFetch(`/api/rooms/${roomId}`, { method: 'DELETE' });
    setRooms((current) => current.filter((room) => room.id !== roomId));
    await loadRoom(null);
  };

  const handleRequest = async (roomIdOrUserId, userIdOrAction, actionMaybe) => {
    let roomId = activeRoom?.id;
    let userId = roomIdOrUserId;
    let action = userIdOrAction;

    if (actionMaybe) {
      roomId = roomIdOrUserId;
      userId = userIdOrAction;
      action = actionMaybe;
    }

    if (!roomId || !userId) return;
    await apiFetch(`/api/rooms/${roomId}/requests/${userId}`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
    if (activeRoom?.id === roomId) {
      await reloadActiveRoom();
    }
    await refreshRooms();
  };

  const handleOpenSettle = (toUserId, amount, name, billId = null) => {
    setSettleTarget({ toUserId, amount, name, billId });
  };

  const executeSettle = async () => {
    if (!activeRoom || !settleTarget) return;
    setSettleLoading(true);
    try {
      await apiFetch(`/api/rooms/${activeRoom.id}/settle`, {
        method: 'POST',
        body: JSON.stringify({
          toUserId: settleTarget.toUserId,
          amount: settleTarget.amount,
          billId: settleTarget.billId,
        }),
      });
      audioRef.current?.play().catch(() => {});
      setSettleTarget(null);
      await reloadActiveRoom();
      await refreshWallet();
    } catch (err) {
      alert(err.message || 'Settlement failed');
    } finally {
      setSettleLoading(false);
    }
  };

  const { netTotal, debts } = useMemo(
    () => calculateRoomBalances(roomDetails?.bills, roomDetails?.members, user),
    [roomDetails?.bills, roomDetails?.members, user],
  );

  const hasDebtsToPay = useMemo(() => debts.some((d) => d.net < -0.001), [debts]);

  const openPlusMenu = (mode = 'create-room') => {
    setPlusMode(mode);
    setPlusOpen(true);
  };

  return (
    <main className="min-h-screen p-3 text-[#171923] sm:p-5 dark:text-white relative">
      {/* Real-time Join Request Toast Notification */}
      {toastRequest ? (
        <div className="fixed top-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-amber-400/50 bg-white p-4 shadow-2xl dark:border-amber-400/30 dark:bg-[#131724] animate-in slide-in-from-top-4 duration-300">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
            <UsersRound size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">Join Request</p>
            <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
              {toastRequest.user?.name} wants to join {toastRequest.roomName || toastRequest.roomId}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleRequest(toastRequest.roomId, toastRequest.user.id, 'approve');
                  setToastRequest(null);
                }}
                className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-black text-white hover:bg-emerald-600 shadow-xs"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => {
                  handleRequest(toastRequest.roomId, toastRequest.user.id, 'reject');
                  setToastRequest(null);
                }}
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                Reject
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setToastRequest(null)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
          >
            <X size={16} />
          </button>
        </div>
      ) : null}

      <PlusMenu
        open={plusOpen}
        initialMode={plusMode}
        onClose={() => setPlusOpen(false)}
        user={user}
        activeRoom={activeRoom}
        roomDetails={roomDetails}
        wallet={wallet}
        onRoomCreated={(room) => {
          setCreatedRoomCredentials(room);
          if (room?.id) {
            loadRoom({ id: room.id }).catch(() => {});
          }
        }}
        onRoomsChanged={refreshRooms}
        onRoomLoaded={reloadActiveRoom}
      />

      <ChangePasswordModal
        open={editingPassword && !!activeRoom}
        activeRoom={activeRoom}
        newRoomPassword={newRoomPassword}
        setNewRoomPassword={setNewRoomPassword}
        passwordError={passwordError}
        onClose={() => setEditingPassword(false)}
        onSubmit={handleUpdatePassword}
      />

      <section className="mx-auto flex h-[calc(100vh-24px)] max-w-[1540px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl transition-colors duration-300 sm:h-[calc(100vh-40px)] dark:border-zinc-800 dark:bg-[#10131e]">
        {/* Left Wallet Panel */}
        <div className="hidden min-h-0 border-r border-slate-200 lg:flex dark:border-zinc-800">
          <WalletPanel wallet={wallet} refreshWallet={refreshWallet} />
        </div>

        {/* Center Chat Area */}
        <div className="flex min-w-0 flex-1 flex-col bg-[#f3f6f9] dark:bg-[#090b12]">
          <ChatHeader
            activeRoom={activeRoom}
            rooms={rooms}
            onlineLabel={onlineLabel}
            roomDetails={roomDetails}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
            activeRoomPassword={activeRoomPassword}
            copiedField={copiedField}
            copyText={copyText}
            copyRoomInvite={copyRoomInvite}
            setNewRoomPassword={setNewRoomPassword}
            setEditingPassword={setEditingPassword}
            openPlusMenu={openPlusMenu}
            loadRoom={loadRoom}
            hasDebtsToPay={hasDebtsToPay}
            darkMode={darkMode}
            onToggleTheme={onToggleTheme}
            onLogout={onLogout}
          />

          {/* Pending Members Approval Banner inside Active Room for Admin */}
          {activeRoom && pendingMembers.length > 0 && roomDetails?.room?.role === 'admin' ? (
            <div className="mx-4 mt-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3.5 shadow-sm dark:border-amber-400/20 dark:bg-amber-950/40 animate-in fade-in duration-200">
              <div className="flex items-center gap-2 mb-2">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                <span className="text-xs font-black uppercase tracking-wider text-amber-900 dark:text-amber-300">
                  Pending Join Requests ({pendingMembers.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {pendingMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-xs dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <span className="text-xs font-bold text-slate-900 dark:text-white">{member.name}</span>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500">{member.email}</span>
                    <button
                      type="button"
                      onClick={() => handleRequest(activeRoom.id, member.id, 'approve')}
                      className="flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-black text-white transition hover:bg-emerald-600 shadow-xs"
                      title="Approve member"
                    >
                      <Check size={12} />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRequest(activeRoom.id, member.id, 'reject')}
                      className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
                      title="Reject member"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Splitwise Balances Ribbon inside Active Room */}
          {activeRoom ? (
            <SplitwiseStatusBanner
              netTotal={netTotal}
              debts={debts}
              onOpenSplitBill={() => openPlusMenu('split-bill')}
              onOpenSettle={handleOpenSettle}
            />
          ) : null}

          {/* Messages & Lobby Feed with Scroll-Up Infinite Loading */}
          <div ref={scrollerRef} onScroll={handleChatScroll} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto flex max-w-4xl flex-col gap-3">
              {!activeRoom ? (
                <RoomLobby
                  user={user}
                  rooms={rooms}
                  incomingRequests={incomingRequests}
                  onSelectRoom={loadRoom}
                  onCreateRoom={() => openPlusMenu('create-room')}
                  onJoinRoom={() => openPlusMenu('join-room')}
                  onHandleRequest={handleRequest}
                />
              ) : null}

              {/* Top Loading Indicator for Older 50 Messages */}
              {activeRoom && loadingOlder ? (
                <div className="mx-auto my-2 flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-4 py-1.5 text-xs font-bold text-slate-600 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#19a7b8] border-t-transparent dark:border-[#38bdf8]" />
                  Retrieving previous 50 messages...
                </div>
              ) : null}

              {/* Beginning of History Marker */}
              {activeRoom && !hasMoreMessages && roomMessages.length >= 50 ? (
                <div className="mx-auto my-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-600">
                  &bull; Beginning of room history &bull;
                </div>
              ) : null}

              {visibleMessages.map((item, index) => (
                <ChatMessageItem key={item.id || index} item={item} index={index} user={user} />
              ))}

              {/* Wave Bouncing In-Chat Typing Indicator */}
              {activeRoom && typingUsers.length > 0 ? (
                <div className="flex self-start items-center gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-2.5 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-[#131724]/90">
                  <div className="flex items-center gap-1 text-[#19a7b8] dark:text-[#38bdf8]">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
                    <strong className="text-slate-900 dark:text-white">{typingUsers.join(', ')}</strong>{' '}
                    {typingUsers.length === 1 ? 'is' : 'are'} typing...
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Chat Message Input Form */}
          <ChatInput
            activeRoom={activeRoom}
            draft={draft}
            setDraft={setDraft}
            sendMessage={sendMessage}
            openPlusMenu={openPlusMenu}
            hasDebtsToPay={hasDebtsToPay}
            socketRef={socketRef}
            typingTimerRef={typingTimerRef}
          />
        </div>

        {/* Right Rooms Sidebar */}
        <RoomsPanel
          user={user}
          rooms={rooms}
          activeRoom={activeRoom}
          roomDetails={roomDetails}
          onSelectRoom={loadRoom}
          onDeleteRoom={deleteRoom}
          onHandleRequest={handleRequest}
          onOpenSplitBill={() => openPlusMenu('split-bill')}
          onSettleUp={handleOpenSettle}
        />
      </section>

      {/* Settle Up Confirmation Modal */}
      <SettleModal
        settleTarget={settleTarget}
        wallet={wallet}
        settleLoading={settleLoading}
        onClose={() => setSettleTarget(null)}
        onConfirm={executeSettle}
      />

      {/* Mobile Wallet Drawer / Panel */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 shadow-2xl lg:hidden dark:border-zinc-800">
        <WalletPanel wallet={wallet} refreshWallet={refreshWallet} />
      </div>
    </main>
  );
}

