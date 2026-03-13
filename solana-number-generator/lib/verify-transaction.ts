// lib/verify-transaction.ts
import { PumpAgent } from "@pump-fun/agent-payments-sdk";
import { PublicKey } from "@solana/web3.js";

export async function verifyPaymentTx(params: {
  user: string;
  amount: number;
  memo: number;
  startTime: number;
  endTime: number;
}): Promise<boolean> {
  if (!process.env.AGENT_TOKEN_MINT_ADDRESS) {
    throw new Error("AGENT_TOKEN_MINT_ADDRESS environment variable not set");
  }
  if (!process.env.CURRENCY_MINT) {
    throw new Error("CURRENCY_MINT environment variable not set");
  }

  const agentMint = new PublicKey(process.env.AGENT_TOKEN_MINT_ADDRESS);
  const agent = new PumpAgent(agentMint);

  const invoiceParams = {
    user: new PublicKey(params.user),
    currencyMint: new PublicKey(process.env.CURRENCY_MINT),
    amount: params.amount,
    memo: params.memo,
    startTime: params.startTime,
    endTime: params.endTime,
  };

  try {
    const verified = await agent.validateInvoicePayment(invoiceParams);
    return verified;
  } catch (error) {
    console.error("Payment verification error:", error);
    return false;
  }
}

export async function verifyPaymentWithRetries(
  params: {
    user: string;
    amount: number;
    memo: number;
    startTime: number;
    endTime: number;
  },
  maxRetries: number = 10,
  delayMs: number = 2000
): Promise<boolean> {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const verified = await verifyPaymentTx(params);
    if (verified) {
      console.log(`Payment verified on attempt ${attempt + 1}`);
      return true;
    }

    if (attempt < maxRetries - 1) {
      console.log(
        `Payment not verified yet (attempt ${attempt + 1}/${maxRetries}), retrying...`
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  console.log("Payment verification failed after all retries");
  return false;
}
