import { NextResponse } from 'next/server';

/**
 * Handles the payment verification request
 * Proxying through the server to avoid CORS issues
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const { token, transactionDate } = body;

    if (!token) {
      return NextResponse.json(
        { success: false, errorMessage: "Transaction token is required" },
        { status: 400 }
      );
    }

    console.log("Server verification request:", { token, transactionDate });

    // Hardcoded config for now, ideally strictly from env/config
    // Re-using the config logic from paymentService but server-side
    // You might want to move PAYMENT_CONFIG to a shared separate file later
    // For now, I'll duplicate the minimal needed config or hardcode
    const MERCHANT_ID = process.env.MERCHANT_ID;

    const requestPayload = {
      merchant: {
        identifier: MERCHANT_ID
      },
      transaction: {
        deviceIdentifier: "S",
        currency: "INR",
        dateTime: transactionDate,
        token: token,
        requestType: "S"
      }
    };

    console.log("Calling Worldline API from Server:", JSON.stringify(requestPayload));

    const response = await fetch('https://securepg.paynimo.com/api/paynimoV2.req', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestPayload),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log("Worldline Response:", JSON.stringify(data));

    return NextResponse.json(data);

  } catch (error) {
    console.error("Server verification error:", error);
    return NextResponse.json(
      { success: false, errorMessage: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
