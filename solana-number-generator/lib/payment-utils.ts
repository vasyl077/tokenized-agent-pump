// lib/payment-utils.ts

export interface InvoiceParams {
  amount: string;
  memo: string;
  startTime: string;
  endTime: string;
}

export function generateInvoiceParams(): InvoiceParams {
  // Generate unique memo (13-digit number)
  const memo = String(Math.floor(Math.random() * 900000000000) + 100000);
  
  // Current time in Unix seconds
  const now = Math.floor(Date.now() / 1000);
  
  // Valid for 24 hours
  const startTime = String(now);
  const endTime = String(now + 86400);
  
  // 0.1 SOL in lamports (9 decimals)
  const amount = process.env.PRICE_AMOUNT || "100000000";

  return { amount, memo, startTime, endTime };
}

export async function buildPaymentTransaction(params: {
  userWallet: string;
  amount: string;
  memo: string;
  startTime: string;
  endTime: string;
}): Promise<{ transaction: string; invoiceParams: InvoiceParams }> {
  const { buildPaymentTx } = await import("./build-transaction");
  
  const txBase64 = await buildPaymentTx(params);
  
  return {
    transaction: txBase64,
    invoiceParams: {
      amount: params.amount,
      memo: params.memo,
      startTime: params.startTime,
      endTime: params.endTime,
    },
  };
}

export async function verifyPayment(params: {
  user: string;
  amount: number;
  memo: number;
  startTime: number;
  endTime: number;
}): Promise<boolean> {
  const { verifyPaymentTx } = await import("./verify-transaction");
  
  return verifyPaymentTx(params);
}
