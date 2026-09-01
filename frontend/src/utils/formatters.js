export const currency = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatMoney = (amount) => `Rs. ${currency.format(amount || 0)}`;

