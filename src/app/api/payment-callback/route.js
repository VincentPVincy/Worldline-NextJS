import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    // Worldline sends data as application/x-www-form-urlencoded
    const formData = await request.formData();
    const data = {};
    
    // Convert FormData to a plain object
    for (const [key, value] of formData.entries()) {
      data[key] = value;
    }
    
    console.log("📥 Payment Callback Received:", data);

    // The 'msg' field usually contains the pipe-separated string response
    // But we'll capture everything just in case
    
    // Set a cookie with the response data so the client page can read it
    const cookieStore = await cookies();
    cookieStore.set('payment_response_log', JSON.stringify(data), {
      path: '/',
      maxAge: 300, // 5 minutes expiry
      httpOnly: false, // Allow client-side JS to read it
    });

    // Redirect back to the home page (where the payment checkout is)
    // You might want to append a query param to trigger a clean-up or specific view
    return NextResponse.redirect(new URL('/', request.url), 303); // 303 See Other is correct for POST->GET redirect

  } catch (error) {
    console.error("❌ Error handling payment callback:", error);
    return NextResponse.json(
      { success: false, errorMessage: "Failed to process callback" },
      { status: 500 }
    );
  }
}
