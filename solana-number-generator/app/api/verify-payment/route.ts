// app/api/verify-payment/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifyPaymentWithRetries } from "@/lib/verify-transaction";

export async function POST(request: NextRequest) {
  try {
    const { user, amount, memo, startTime, endTime } = await request.json();

    // Validate required parameters
    if (!user || amount === undefined || !memo || !startTime || !endTime) {
      return NextResponse.json(
        {
          error:
            "Missing required parameters: user, amount, memo, startTime, endTime",
        },
        { status: 400 }
      );
    }

    // Verify payment with retries (up to 10 attempts, 2 second delays)
    const verified = await verifyPaymentWithRetries({
      user,
      amount: Number(amount),
      memo: Number(memo),
      startTime: Number(startTime),
      endTime: Number(endTime),
    });

    return NextResponse.json({
      success: true,
      verified,
    });
  } catch (error) {
    console.error("Error verifying payment:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to verify payment",
      },
      { status: 500 }
    );
  }
}
