export function calculateRoomBalances(bills = [], members = [], currentUser) {
  if (!currentUser) return { netTotal: 0, debts: [], totalOwedToMe: 0, totalIOwe: 0 };

  const debtMap = new Map();

  for (const member of members) {
    if (member.id !== currentUser.id && member.status === 'approved') {
      debtMap.set(member.id, {
        userId: member.id,
        name: member.name,
        email: member.email || '',
        theyOweMe: 0,
        iOweThem: 0,
        net: 0,
      });
    }
  }

  for (const bill of bills) {
    const creatorId = bill.createdById;
    const creatorName = bill.createdBy;
    const shares = bill.shares || [];

    for (const s of shares) {
      const shareVal = Number(s.share || 0);
      const paidVal = Number(s.paid || 0);
      const remaining = Math.max(0, shareVal - paidVal);
      if (remaining <= 0) continue;

      if (s.userId === creatorId) {
        // Creator's own portion - not owed
        continue;
      }

      if (creatorId === currentUser.id) {
        if (debtMap.has(s.userId)) {
          debtMap.get(s.userId).theyOweMe += remaining;
        } else {
          debtMap.set(s.userId, {
            userId: s.userId,
            name: s.name || 'Member',
            email: '',
            theyOweMe: remaining,
            iOweThem: 0,
            net: 0,
          });
        }
      } else if (s.userId === currentUser.id) {
        if (debtMap.has(creatorId)) {
          debtMap.get(creatorId).iOweThem += remaining;
        } else {
          debtMap.set(creatorId, {
            userId: creatorId,
            name: creatorName || 'Member',
            email: '',
            theyOweMe: 0,
            iOweThem: remaining,
            net: 0,
          });
        }
      }
    }
  }

  const debts = [];
  let totalOwedToMe = 0;
  let totalIOwe = 0;

  for (const item of debtMap.values()) {
    item.net = item.theyOweMe - item.iOweThem;
    if (item.theyOweMe > 0 || item.iOweThem > 0 || Math.abs(item.net) > 0.001) {
      debts.push(item);
      if (item.net > 0) totalOwedToMe += item.net;
      else if (item.net < 0) totalIOwe += Math.abs(item.net);
    }
  }

  // Sort: debts you owe first (negative net), then debts owed to you (positive net)
  debts.sort((a, b) => a.net - b.net);

  const netTotal = totalOwedToMe - totalIOwe;

  return { netTotal, debts, totalOwedToMe, totalIOwe };
}

