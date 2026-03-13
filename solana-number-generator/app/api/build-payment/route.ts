// app/api/build-payment/route.ts
import { NextRequest, NextResponse } from "next/server";
import { generateInvoiceParams, buildPaymentTransaction } from "@/lib/payment-utils";

export async function POST(request: NextRequest) {
  try {
    const { userWallet } = await request.json();

    if (!userWallet) {
      return NextResponse.json(
        { error: "userWallet is required" },
        { status: 400 }
      );
    }

    // Generate invoice parameters
    const invoiceParams = generateInvoiceParams();

    // Build payment transaction
    const { transaction } = await buildPaymentTransaction({
      userWallet,
      ...invoiceParams,
    });

    return NextResponse.json({
      success: true,
      transaction,
      invoiceParams,
    });
  } catch (error) {
    console.error("Error building payment transaction:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to build payment transaction",
      },
      { status: 500 }
    );
  }
}
