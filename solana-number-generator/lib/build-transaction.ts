// lib/build-transaction.ts
import {
  Connection,
  PublicKey,
  Transaction,
  ComputeBudgetProgram,
} from "@solana/web3.js";
import { PumpAgent } from "@pump-fun/agent-payments-sdk";

export async function buildPaymentTx(params: {
  userWallet: string;
  amount: string;
  memo: string;
  startTime: string;
  endTime: string;
}): Promise<string> {
  if (!process.env.SOLANA_RPC_URL) {
    throw new Error("SOLANA_RPC_URL environment variable not set");
  }
  if (!process.env.AGENT_TOKEN_MINT_ADDRESS) {
    throw new Error("AGENT_TOKEN_MINT_ADDRESS environment variable not set");
  }
  if (!process.env.CURRENCY_MINT) {
    throw new Error("CURRENCY_MINT environment variable not set");
  }

  const connection = new Connection(process.env.SOLANA_RPC_URL);
  const agentMint = new PublicKey(process.env.AGENT_TOKEN_MINT_ADDRESS);
  const currencyMint = new PublicKey(process.env.CURRENCY_MINT);

  const agent = new PumpAgent(agentMint, "mainnet", connection);
  const userPublicKey = new PublicKey(params.userWallet);

  // Build payment instructions
  const instructions = await agent.buildAcceptPaymentInstructions({
    user: userPublicKey,
    currencyMint,
    amount: params.amount,
    memo: params.memo,
    startTime: params.startTime,
    endTime: params.endTime,
    computeUnitPrice: 100_000, // Set priority fee
  });

  // Get recent blockhash
  const { blockhash } = await connection.getLatestBlockhash("confirmed");

  // Build transaction
  const tx = new Transaction();
  tx.recentBlockhash = blockhash;
  tx.feePayer = userPublicKey;
  tx.add(...instructions);

  // Serialize as base64
  const serializedTx = tx
    .serialize({ requireAllSignatures: false })
    .toString("base64");

  return serializedTx;
}
