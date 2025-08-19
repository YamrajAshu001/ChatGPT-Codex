function formatAmount(amount) {
  const fixed = Number(amount).toFixed(2);
  return fixed;
}

export function buildUpiUri({ payeeVpa, payeeName, amount, transactionRef, transactionNote }) {
  if (!payeeVpa) throw new Error('payeeVpa required');
  const params = new URLSearchParams();
  params.set('pa', payeeVpa);
  if (payeeName) params.set('pn', payeeName);
  if (amount) params.set('am', formatAmount(amount));
  if (transactionRef) params.set('tr', transactionRef);
  if (transactionNote) params.set('tn', String(transactionNote).slice(0, 35));
  params.set('cu', 'INR');
  return `upi://pay?${params.toString()}`;
}

