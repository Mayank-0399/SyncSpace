const BILL_PREFIX = '__SYNC_BILL__:';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Resolve saved bill references against current shares, including after a settlement.
async function hydrateBillMessages(pool, roomId, messages) {
  const ids = [...new Set(messages.filter(m => typeof m.message === 'string' && m.message.startsWith(BILL_PREFIX))
    .map(m => m.message.slice(BILL_PREFIX.length)).filter(id => UUID.test(id)))];
  if (!ids.length) return messages;
  const { rows } = await pool.query(`
    SELECT bs.id, bs.title, bs.total_cents, bs.created_at, bs.created_by, creator.name AS creator_name,
      COALESCE(json_agg(json_build_object('userId', bss.user_id, 'name', u.name,
        'share', bss.share_cents / 100.0, 'paid', bss.paid_cents / 100.0) ORDER BY u.name)
        FILTER (WHERE bss.user_id IS NOT NULL), '[]') AS shares
    FROM bill_splits bs JOIN users creator ON creator.id = bs.created_by
    LEFT JOIN bill_split_shares bss ON bss.bill_id = bs.id LEFT JOIN users u ON u.id = bss.user_id
    WHERE bs.room_id = $1 AND bs.id = ANY($2::uuid[])
    GROUP BY bs.id, creator.name
  `, [roomId, ids]);
  const bills = new Map(rows.map(b => [b.id, { id: b.id, title: b.title, total: Number(b.total_cents) / 100,
    createdAt: b.created_at, createdById: b.created_by, createdBy: b.creator_name, shares: b.shares }]));
  return messages.map(m => {
    if (typeof m.message !== 'string' || !m.message.startsWith(BILL_PREFIX)) return m;
    const bill = bills.get(m.message.slice(BILL_PREFIX.length));
    return bill ? { ...m, type: 'bill', bill } : { ...m, message: 'Bill unavailable' };
  });
}

module.exports = { BILL_PREFIX, hydrateBillMessages };
