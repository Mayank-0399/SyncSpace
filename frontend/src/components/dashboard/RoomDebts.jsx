import { money } from '../../lib/format.js';
import { ArrowRightLeft, CheckCircle2 } from 'lucide-react';

export default function RoomDebts({ debts = [], userId, onPay, paymentBusy }) {
  return <section className="room-debts">
    <div className="debt-heading"><ArrowRightLeft size={16} /><h3>Who owes whom</h3></div>
    {!debts.length && <div className="debt-empty"><span><CheckCircle2 size={20} /></span><div><b>All settled</b><small>There are no outstanding debts.</small></div></div>}
    {debts.map(debt => <article className="debt-row" key={`${debt.fromUserId}-${debt.toUserId}`}>
      <div><b>{debt.fromUserId === userId ? 'You' : debt.fromName} → {debt.toUserId === userId ? 'You' : debt.toName}</b><small>Outstanding · {money(debt.amount)}</small></div>
      {debt.fromUserId === userId && <button className="split-pay-button" disabled={paymentBusy} onClick={() => onPay(debt)}>Pay</button>}
    </article>)}
  </section>;
}
