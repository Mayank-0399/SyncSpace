import { Receipt, Wallet as WalletIcon } from 'lucide-react';
import { money } from '../../lib/format.js';

export default function Message({ m, user, onPay, paymentBusy }) {
  const owned = id => id && id === user.id ? ' chat-owned' : '';
  if (m.type === 'bill' && m.bill) {
    const bill = m.bill;
    const debtors = (bill.shares || []).filter(share => share.userId !== bill.createdById);
    const owed = share => Math.max(0, Math.round((Number(share.share) - Number(share.paid || 0)) * 100) / 100);
    const remaining = debtors.reduce((sum, share) => sum + owed(share), 0);
    const percent = bill.total ? Math.min(100, Math.round((1 - remaining / Number(bill.total)) * 100)) : 0;
    const myShare = debtors.find(share => share.userId === user.id && owed(share) > 0);
    return <article className={`chat-bill split-chat-card${owned(bill.createdById || m.userId)}`}>
      <div className="bill-main"><span className="stat-icon violet-bg"><Receipt /></span><div><small className="split-kicker">SPLIT BILL</small><b>{bill.title}</b><small>Paid by {bill.createdById === user.id ? 'you' : bill.createdBy || 'room member'}</small></div><strong>{money(bill.total)}</strong></div>
      <div className="split-debtors">{debtors.map(share => <div key={share.userId}><span>{share.userId === user.id ? 'You' : share.name} {owed(share) ? 'owe' : '· settled'}</span><b>{owed(share) ? money(owed(share)) : 'Paid'}</b></div>)}</div>
      <div className="bill-progress-label"><span>{remaining > 0 ? 'Outstanding' : 'Fully settled'}</span><span>{percent}% settled</span></div>
      <div className="progress"><i style={{ width: `${percent}%` }} /></div>
      {myShare && <button className="split-pay-button" disabled={paymentBusy} onClick={() => onPay({ toUserId: bill.createdById, toName: bill.createdBy, amount: owed(myShare), billId: bill.id })}>Pay {money(owed(myShare))} to {bill.createdBy}</button>}
    </article>;
  }
  let payment = m;
  if (typeof m.message === 'string' && m.message.startsWith('__SYNC_PAYMENT__:')) {
    try { payment = JSON.parse(m.message.slice(17)); } catch { payment = null; }
  }
  if (typeof m.message === 'string' && m.message.startsWith('__SYNC_SETTLEMENT__:')) {
    try { payment = JSON.parse(m.message.slice(20)); } catch { payment = null; }
  }
  if (m.type === 'payment' || payment !== m) {
    if (!payment) return <article className={`settlement${owned(m.userId)}`}><span className="green">Wallet settlement complete</span></article>;
    const senderId = payment.fromUserId || m.userId;
    const sender = senderId === user.id ? 'You' : payment.fromName || m.name || 'Member';
    const recipient = payment.toUserId === user.id ? 'you' : payment.toName || 'member';
    return <article className={`settlement${owned(senderId)}`}><div><span className="stat-icon green-bg"><WalletIcon /></span><div><small>WALLET PAYMENT</small><b>{sender} paid {money(payment.amount)} to {recipient}</b></div><strong className="green">Settled</strong></div>{payment.splitApplied > 0 && <p className="green">{money(payment.splitApplied)} applied to Splitwise</p>}{payment.note && <p>{payment.note}</p>}</article>;
  }
  if (typeof m.message === 'string' && m.message.startsWith('__SYNC_BILL__:')) return null;
  const mine = m.userId === user.id;
  return <article className={`message ${mine ? 'mine' : ''}`}><small>{mine ? 'You' : m.name}</small><p>{m.message}</p></article>;
}
