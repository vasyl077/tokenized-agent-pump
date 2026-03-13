// app/page.tsx
"use client";

import React, { useState } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Transaction } from "@solana/web3.js";
import { Zap, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface InvoiceParams {
  amount: string;
  memo: string;
  startTime: string;
  endTime: string;
}

type PaymentState =
  | "idle"
  | "building"
  | "signing"
  | "verifying"
  | "success"
  | "error";

export default function Home() {
  const { publicKey, signTransaction } = useWallet();
  const { connection } = useConnection();

  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [randomNumber, setRandomNumber] = useState<number | null>(null);
  const [error, setError] = useState<string>("");
  const [txSignature, setTxSignature] = useState<string>("");

  const generateRandomNumber = () => {
    return Math.floor(Math.random() * 1001);
  };

  const handlePayment = async () => {
    if (!publicKey || !signTransaction) {
      setError("Please connect your wallet first");
      return;
    }

    setError("");
    setTxSignature("");
    setPaymentState("building");

    try {
      // Step 1: Build payment transaction on server
      const buildResponse = await fetch("/api/build-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userWallet: publicKey.toString() }),
      });

      if (!buildResponse.ok) {
        throw new Error("Failed to build payment transaction");
      }

      const { transaction: txBase64, invoiceParams } = await buildResponse.json();

      // Step 2: Sign transaction
      setPaymentState("signing");
      const tx = Transaction.from(Buffer.from(txBase64, "base64"));
      const signedTx = await signTransaction(tx);

      // Step 3: Send transaction
      const signature = await connection.sendRawTransaction(
        signedTx.serialize(),
        {
          skipPreflight: false,
          preflightCommitment: "confirmed",
        }
      );

      setTxSignature(signature);

      // Wait for confirmation
      const latestBlockhash = await connection.getLatestBlockhash("confirmed");
      await connection.confirmTransaction(
        { signature, ...latestBlockhash },
        "confirmed"
      );

      // Step 4: Verify payment on server
      setPaymentState("verifying");
      const verifyResponse = await fetch("/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user: publicKey.toString(),
          amount: Number(invoiceParams.amount),
          memo: Number(invoiceParams.memo),
          startTime: Number(invoiceParams.startTime),
          endTime: Number(invoiceParams.endTime),
        }),
      });

      if (!verifyResponse.ok) {
        throw new Error("Failed to verify payment");
      }

      const { verified } = await verifyResponse.json();

      if (!verified) {
        throw new Error("Payment verification failed");
      }

      // Step 5: Generate random number
      const number = generateRandomNumber();
      setRandomNumber(number);
      setPaymentState("success");
    } catch (err) {
      console.error("Payment error:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
      setPaymentState("error");
    }
  };

  const isProcessing =
    paymentState === "building" ||
    paymentState === "signing" ||
    paymentState === "verifying";

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div>
            <h1 style={styles.title}>
              <Zap
                size={40}
                style={{ display: "inline-block", marginRight: "0.5rem" }}
              />
              Number Generator
            </h1>
            <p style={styles.subtitle}>Powered by Solana • Secured by Pump.fun</p>
          </div>
          <WalletMultiButton />
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.container}>
          {/* Status Card */}
          {publicKey ? (
            <>
              <div className="card" style={styles.statusCard}>
                <div style={styles.walletInfo}>
                  <CheckCircle
                    size={24}
                    style={{ color: "#00ffd4", marginRight: "0.5rem" }}
                  />
                  <div>
                    <p style={styles.walletLabel}>Wallet Connected</p>
                    <p style={styles.walletAddress}>
                      {publicKey.toString().slice(0, 8)}...
                      {publicKey.toString().slice(-8)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Main Generator Card */}
              <div className="card animate-in" style={styles.generatorCard}>
                <h2 style={styles.cardTitle}>Generate a Random Number</h2>
                <p style={styles.cardDescription}>
                  Pay 0.1 SOL to unlock a random number between 0 and 1000.
                </p>

                {randomNumber !== null ? (
                  <div style={styles.resultContainer}>
                    <div style={styles.resultBox} className="glow">
                      <p style={styles.resultLabel}>Your Number</p>
                      <p style={styles.resultNumber}>{randomNumber}</p>
                    </div>
                    {txSignature && (
                      <p style={styles.signature}>
                        Tx:{" "}
                        <a
                          href={`https://solscan.io/tx/${txSignature}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={styles.link}
                        >
                          {txSignature.slice(0, 12)}...
                        </a>
                      </p>
                    )}
                  </div>
                ) : (
                  <div style={styles.buttonContainer}>
                    <button
                      className="btn-primary"
                      onClick={handlePayment}
                      disabled={isProcessing}
                      style={{
                        opacity: isProcessing ? 0.6 : 1,
                        cursor: isProcessing ? "not-allowed" : "pointer",
                      }}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2
                            size={20}
                            style={{
                              display: "inline-block",
                              marginRight: "0.5rem",
                              animation: "spin 1s linear infinite",
                            }}
                          />
                          {paymentState === "building" && "Building..."}
                          {paymentState === "signing" && "Sign in Wallet..."}
                          {paymentState === "verifying" && "Verifying..."}
                        </>
                      ) : (
                        "Pay 0.1 SOL & Generate"
                      )}
                    </button>
                  </div>
                )}

                {/* Status Messages */}
                {paymentState === "success" && (
                  <div className="status-success" style={styles.statusMessage}>
                    <CheckCircle
                      size={20}
                      style={{ display: "inline-block", marginRight: "0.5rem" }}
                    />
                    Payment successful! Your random number has been generated.
                  </div>
                )}

                {paymentState === "error" && error && (
                  <div className="status-error" style={styles.statusMessage}>
                    <AlertCircle
                      size={20}
                      style={{ display: "inline-block", marginRight: "0.5rem" }}
                    />
                    {error}
                  </div>
                )}

                {isProcessing && (
                  <div className="status-loading" style={styles.statusMessage}>
                    <div className="spinner" style={{ marginRight: "0.5rem" }} />
                    Processing payment on Solana blockchain...
                  </div>
                )}
              </div>

              {/* Info Card */}
              <div className="card" style={styles.infoCard}>
                <h3 style={{ marginBottom: "1rem" }}>How it works</h3>
                <ol style={styles.steps}>
                  <li>Connect your Solana wallet (Phantom, Solflare, or Backpack)</li>
                  <li>Click "Pay 0.1 SOL & Generate" to initiate payment</li>
                  <li>Sign the transaction in your wallet</li>
                  <li>Wait for on-chain verification</li>
                  <li>Receive your random number!</li>
                </ol>
              </div>
            </>
          ) : (
            <div className="card animate-in" style={styles.welcomeCard}>
              <h2 style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                Welcome to Number Generator
              </h2>
              <p style={{ textAlign: "center", marginBottom: "2rem" }}>
                Connect your wallet to get started. You'll need approximately 0.1
                SOL to generate a random number.
              </p>
              <div style={{ textAlign: "center" }}>
                <WalletMultiButton />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>Built with Solana • Powered by Pump.fun Tokenized Agents</p>
      </footer>
    </div>
  );
}

const styles: { [key: string]: React.CSSProperties } = {
  header: {
    background: "rgba(26, 31, 58, 0.6)",
    borderBottom: "1px solid rgba(0, 255, 212, 0.1)",
    backdropFilter: "blur(10px)",
    padding: "2rem",
  },
  headerContent: {
    maxWidth: "1200px",
    margin: "0 auto",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "2rem",
  },
  title: {
    margin: 0,
    fontSize: "2.5rem",
  },
  subtitle: {
    margin: "0.5rem 0 0 0",
    color: "#b19cd9",
    fontSize: "0.95rem",
    letterSpacing: "0.05em",
  },
  main: {
    flex: 1,
    padding: "3rem 2rem",
  },
  container: {
    maxWidth: "800px",
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    gap: "2rem",
  },
  statusCard: {
    display: "flex",
    alignItems: "center",
  },
  walletInfo: {
    display: "flex",
    alignItems: "center",
    gap: "1rem",
  },
  walletLabel: {
    margin: 0,
    fontSize: "0.9rem",
    color: "#b19cd9",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
  },
  walletAddress: {
    margin: "0.25rem 0 0 0",
    fontSize: "1rem",
    color: "#00ffd4",
    fontFamily: '"Space Mono", monospace',
  },
  generatorCard: {
    textAlign: "center",
  },
  cardTitle: {
    margin: "0 0 0.5rem 0",
    fontSize: "1.8rem",
  },
  cardDescription: {
    margin: "0 0 2rem 0",
    color: "#c0c0ff",
    fontSize: "1rem",
  },
  resultContainer: {
    marginTop: "2rem",
  },
  resultBox: {
    background: "rgba(0, 255, 212, 0.05)",
    border: "2px solid rgba(0, 255, 212, 0.3)",
    borderRadius: "0.75rem",
    padding: "2rem",
    marginBottom: "1.5rem",
  },
  resultLabel: {
    margin: "0 0 0.5rem 0",
    color: "#b19cd9",
    fontSize: "0.9rem",
    textTransform: "uppercase",
    letterSpacing: "0.1em",
  },
  resultNumber: {
    margin: 0,
    fontSize: "3.5rem",
    fontWeight: "900",
    background: "linear-gradient(135deg, #00ffd4 0%, #8b00ff 100%)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent" as unknown as string,
    fontFamily: '"Orbitron", sans-serif',
  },
  signature: {
    fontSize: "0.85rem",
    color: "#b19cd9",
    margin: 0,
  },
  link: {
    color: "#00ffd4",
    textDecoration: "none",
    borderBottom: "1px dotted rgba(0, 255, 212, 0.5)",
  },
  buttonContainer: {
    marginTop: "2rem",
  },
  statusMessage: {
    marginTop: "1.5rem",
    display: "flex",
    alignItems: "center",
  },
  infoCard: {
    background: "rgba(26, 31, 58, 0.6)",
    borderLeft: "3px solid rgba(0, 255, 212, 0.4)",
  },
  steps: {
    margin: 0,
    paddingLeft: "1.5rem",
    lineHeight: "1.8",
  },
  welcomeCard: {
    minHeight: "300px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
  },
  footer: {
    background: "rgba(26, 31, 58, 0.6)",
    borderTop: "1px solid rgba(0, 255, 212, 0.1)",
    padding: "2rem",
    textAlign: "center" as const,
    color: "#b19cd9",
    fontSize: "0.9rem",
  },
};
