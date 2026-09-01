const toMoney = (cents) => Number(cents || 0) / 100;

const parseAmountCents = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return Math.round(amount * 100);
};

module.exports = {
  toMoney,
  parseAmountCents,
};

