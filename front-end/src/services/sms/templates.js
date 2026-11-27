// Keep messages short to fit within standard SMS limits (160 chars)

export const SmsTemplates = {
  paymentReceipt: (tx) => {
    return `Dear ${tx.name}, we have received your payment of INR ${tx.amount.toLocaleString('en-IN')} for Invoice ${tx.id}. Thank you!`;
  },
  
  balanceDue: (tx, balance) => {
    return `Dear ${tx.name}, you have a pending balance of INR ${balance.toLocaleString('en-IN')} for Invoice ${tx.id}. Please pay by ${tx.followupDate || 'the due date'}.`;
  },
  
  paymentUpdated: (tx, newAmount) => {
    return `Dear ${tx.name}, your payment for Invoice ${tx.id} has been updated to INR ${newAmount.toLocaleString('en-IN')}.`;
  }
};
