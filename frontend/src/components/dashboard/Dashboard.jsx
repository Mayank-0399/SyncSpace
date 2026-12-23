import { Check, MessageSquare } from 'lucide-react';
import { money } from '../../lib/format.js';

export default function Dashboard({ user, rooms, wallet, roomSummaries, loadingRoomId, openRoom, setTab, setDrawer }) {
  const approvedRooms = rooms.filter(room => room.status === 'approved');

  return <div className="dashboard-scroll"><div className="dashboard">
    <section className="welcome"><div className="eyebrow violet">YOUR WORKSPACE</div><h2>Welcome back, {user.name}</h2><p>Select an active room to chat and split bills, or launch a new private workspace for your teammates.</p></section>
    <div className="stats">
      <article><span className="stat-icon violet-bg"><MessageSquare /></span><div><small>Active Rooms</small><b>{approvedRooms.length}</b></div></article>
      <article><span className="stat-icon green-bg"><Check /></span><div><small>Room Balance</small><b className="green">{Object.values(roomSummaries).some(settled => settled === false) ? 'Active' : 'Settled'}</b></div></article>
      <article onClick={() => { setTab('wallet'); setDrawer(true); }}><span className="stat-icon"><MessageSquare /></span><div><small>Demo Wallet</small><b>{money(wallet.balance)}</b></div></article>
    </div>
    <div className="section-heading">APPROVED ROOMS ({approvedRooms.length})</div>
    <div className="room-grid">{approvedRooms.map(room => {
      const settled = roomSummaries[room.id] !== false;
      const entering = loadingRoomId === room.id;
      return <article className="room-card" key={room.id}>
        <div className="room-card-head"><span className="stat-icon violet-bg"><MessageSquare /></span><div><b>{room.name}</b><small className={settled ? 'green' : 'room-active-status'}>● {settled ? 'Settled' : 'Active'}</small></div><small className="ratio">{room.memberCount}/{room.maxMembers}</small></div>
        <div className="credentials"><span>ID: <b>{room.id}</b></span><span>{room.status}</span></div>
        <button className="enter" onClick={() => openRoom(room)} disabled={entering}>{entering ? <>Entering room<span className="pending-dots"><i>.</i><i>.</i><i>.</i></span></> : 'Enter Room'}</button>
      </article>;
    })}{!approvedRooms.length && <p className="muted">No rooms yet. Create a room or join with an invite.</p>}</div>
  </div></div>;
}
