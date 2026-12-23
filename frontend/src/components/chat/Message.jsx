import { Check, Receipt, Wallet as WalletIcon } from 'lucide-react';
import { money } from '../../lib/format.js';

export default function Message({ m, user }) {
  if (m.type === 'bill') {
    const bill = m.bill;
    const paid = (bill.shares || []).reduce((sum, share) => sum + Number(share.paid || 0), 0);
    const percent = bill.total ? Math.min(100, Math.round(paid / Number(bill.total) * 100)) : 0;
    return <article className="chat-bill"><div className="bill-main"><span className="stat-icon violet-bg"><Receipt /></span><div><b>Split Bill: {bill.title}</b><small>{bill.shares?.length || 0} Participants</small></div><strong>{money(bill.total)}</strong></div><div className="bill-progress-label"><span>Split Status</span><span className="green">{percent === 100 ? 'Fully Settled (100%)' : `${percent}% settled`}</span></div><div className="progress"><i style={{ width: `${percent}%` }} /></div></article>;
  }
  let payment = m;
  if (typeof m.message === 'string' && m.message.startsWith('__SYNC_PAYMENT__:')) {
    try { payment = JSON.parse(m.message.slice(17)); } catch { payment = null; }
  }
  if (m.type === 'payment' || payment !== m) {
    if (!payment) return <article className="settlement"><span className="green">Wallet settlement complete</span></article>;
    return <article className="settlement"><div><span className="stat-icon green-bg"><WalletIcon /></span><div><small>WALLET SETTLEMENT</small><b>{payment.fromName || user.name} paid {money(payment.amount)} to {payment.toName || 'member'}</b></div><strong className="green">Settled</strong></div>{payment.note && <p>{payment.note}</p>}</article>;
  }
  if (typeof m.message === 'string' && m.message.startsWith('__SYNC_SETTLEMENT__:')) {
    try { const paymentData = JSON.parse(m.message.slice(20)); return <article className="settlement"><div><span className="stat-icon green-bg"><WalletIcon /></span><div><small>WALLET SETTLEMENT</small><b>{paymentData.fromName} paid {money(paymentData.amount)} to {paymentData.toName}</b></div><strong className="green">Settled</strong></div>{paymentData.note && <p>{paymentData.note}</p>}</article>; } catch { return null; }
  }
  const mine = m.userId === user.id;
  return <article className={`message ${mine ? 'mine' : ''}`}><small>{mine ? 'You' : m.name}</small><p>{m.message}</p></article>;
}

