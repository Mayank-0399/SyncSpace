// Apply a room wallet payment to the sender's debts to the recipient, oldest first.
// Call inside the same transaction as the wallet transfer.
async function applyRoomPayment(client, { roomId, fromUserId, toUserId, amountCents, paidAt = null }) {
  const { rows } = await client.query(`
    SELECT s.bill_id, s.share_cents, s.paid_cents
    FROM bill_split_shares s JOIN bill_splits b ON b.id = s.bill_id
    WHERE b.room_id = $1 AND b.created_by = $2 AND s.user_id = $3
      AND s.user_id <> b.created_by AND s.paid_cents < s.share_cents
      AND ($4::timestamptz IS NULL OR b.created_at <= $4::timestamptz)
    ORDER BY b.created_at, b.id FOR UPDATE OF s
  `, [roomId, toUserId, fromUserId, paidAt]);
  let remaining = BigInt(amountCents);
  for (const share of rows) {
    if (remaining === 0n) break;
    const due = BigInt(share.share_cents) - BigInt(share.paid_cents);
    const applied = remaining < due ? remaining : due;
    await client.query('UPDATE bill_split_shares SET paid_cents = paid_cents + $1 WHERE bill_id = $2 AND user_id = $3',
      [applied.toString(), share.bill_id, fromUserId]);
    remaining -= applied;
  }
  return BigInt(amountCents) - remaining;
}

async function recordRoomAllocation(client, transferId, messageId, roomId, applied) {
  await client.query(`INSERT INTO room_wallet_allocations (transfer_id, message_id, room_id, applied_cents)
    VALUES ($1, $2, $3, $4)`, [transferId, messageId, roomId, applied.toString()]);
}

module.exports = { applyRoomPayment, recordRoomAllocation };
