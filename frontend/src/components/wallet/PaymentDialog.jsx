import { useEffect, useRef } from 'react';
import { Wallet, X } from 'lucide-react';
import { money } from '../../lib/format.js';
import PendingDots from '../common/PendingDots.jsx';

export default function PaymentDialog({ debt, busy, error, onCancel, onConfirm }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog ref={dialog} className="payment-dialog" aria-labelledby="payment-dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onCancel(); }}
    onClick={event => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
    <div className="payment-dialog-content">
      <div className="payment-dialog-heading">
        <span className="payment-dialog-icon"><Wallet size={21} /></span>
        <button type="button" className="icon-btn" aria-label="Close payment dialog" onClick={onCancel} disabled={busy}><X size={17} /></button>
      </div>
      <h2 id="payment-dialog-title">Confirm payment</h2>
      <p>Pay this outstanding balance from your demo wallet.</p>
      <div className="payment-dialog-details"><span>Pay to <b>{debt.toName}</b></span><span>Amount <b>{money(debt.amount)}</b></span></div>
      {error && <p className="payment-dialog-error" role="alert">{error}</p>}
      <div className="payment-dialog-actions">
        <button type="button" className="secondary" onClick={onCancel} disabled={busy} autoFocus>Cancel</button>
        <button type="button" className="primary" onClick={onConfirm} disabled={busy}>{busy ? <>Paying<PendingDots /></> : 'Confirm payment'}</button>
      </div>
    </div>
  </dialog>;
}
