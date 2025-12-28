"use client";

import PaymentErrorModal from "@/components/PaymentErrorModal";
import { getWorldlineCheckoutConfig, verifyTransactionStatus } from "@/utils/paymentService";
import Head from "next/head";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useCallback, useEffect, useId, useState } from "react";

export default function PaymentPage() {
	const router = useRouter();
	const [amount, setAmount] = useState(1);
	const [isLoading, setIsLoading] = useState(false);
	const [isVerifying, setIsVerifying] = useState(false);
	const [verificationResult, setVerificationResult] = useState(null);
	const [rawResponseLog, setRawResponseLog] = useState(null); // New state for raw log
	const [error, setError] = useState(null);
	const [isErrorModalOpen, setIsErrorModalOpen] = useState(false);
	const [scriptsLoaded, setScriptsLoaded] = useState(false);

	// Restore state from session storage on mount (handling page reloads)
	useEffect(() => {
		const savedResult = sessionStorage.getItem("paymentVerificationResult");
		if (savedResult) {
			try {
				const parasedResult = JSON.parse(savedResult);
				setVerificationResult(parasedResult);
				console.log("Restored verification result from session storage:", parasedResult);
				sessionStorage.removeItem("paymentVerificationResult");
			} catch (e) {
				console.error("Failed to parse saved result", e);
			}
		}

		const savedError = sessionStorage.getItem("paymentError");
		if (savedError) {
			setError(savedError);
			sessionStorage.removeItem("paymentError");
		}

		const savedRawLog = sessionStorage.getItem("paymentRawResponse");
		if (savedRawLog) {
			try {
				const parsedLog = JSON.parse(savedRawLog);
				setRawResponseLog(parsedLog);
				console.log("Restored raw response log from session storage");
				// Optional: clear it or keep it? Keeping it might be better for persistent debugging until manual clear
				// sessionStorage.removeItem("paymentRawResponse"); 
			} catch (e) {
				console.error("Failed to parse saved raw log", e);
			}
		}

		// Check for cookie from server redirect
		const getCookie = (name) => {
			const value = `; ${document.cookie}`;
			const parts = value.split(`; ${name}=`);
			if (parts.length === 2) return parts.pop().split(';').shift();
		}

		const cookieLog = getCookie("payment_response_log");
		if (cookieLog) {
			try {
				const parsedCookieLog = JSON.parse(decodeURIComponent(cookieLog));
				console.log("📥 Found payment log from cookie:", parsedCookieLog);
				setRawResponseLog(parsedCookieLog);

				// Also save to session storage for persistence
				sessionStorage.setItem("paymentRawResponse", JSON.stringify(parsedCookieLog));

				// Clear the cookie so we don't keep reading it
				document.cookie = "payment_response_log=; path=/; max-age=0";
			} catch (e) {
				console.error("Failed to parse cookie log", e);
			}
		}
	}, []);

	// Handle the response from Worldline
	const handleResponse = useCallback(async (response) => {
		console.group("🔄 Payment Response Handler");
		console.log("Raw response:", JSON.stringify(response, null, 2));

		// Alert to pause execution and allow user to view logs before any potential redirect
		// alert("Payment Response Received. Check console logs now. Click OK to proceed.");

		setRawResponseLog(response); // Capture raw response for UI display
		sessionStorage.setItem("paymentRawResponse", JSON.stringify(response)); // Persist to session storage

		setVerificationResult(null); // Reset previous result

		try {
			if (!response) {
				console.error("❌ Empty response received");
				setError("Received empty response from payment gateway");
				setIsErrorModalOpen(true);
				return;
			}

			if (response.status === "success") {
				console.log("✅ Payment successful on client, initiating verification...");
				console.log("Transaction ID:", response.txnId);

				// Start verification
				setIsVerifying(true);

				// Verify the transaction
				// Note: Worldline response might not always have the date, so we use current date as fallback
				// In a real scenario, it's safer to use the date from your backend order record
				const result = await verifyTransactionStatus(
					response.txnId,
					new Date() // Using current date for verification
				);

				setVerificationResult(result);

				// Save to session storage in case the page reloads immediately after
				sessionStorage.setItem("paymentVerificationResult", JSON.stringify(result));

				if (result.success) {
					console.log("✅ Payment Verified Successfully! Redirecting...");
					// Redirect to verification page on success
					// router.push(`/verify-transaction?transactionId=${result.transactionId || response.txnId}`);
					alert("Payment Verified! Check logs below. Redirect disabled for debugging.");
				} else {
					console.error("❌ Payment Verification Failed:", result.errorMessage);
					const errorMsg = `Payment verification failed: ${result.errorMessage}`;
					setError(errorMsg);
					setIsErrorModalOpen(true);
					sessionStorage.setItem("paymentError", errorMsg);
				}

				setIsVerifying(false);
			} else if (response.status === "failure") {
				console.error("❌ Payment failed:", response.errorMessage);
				console.log("Error code:", response.errorCode);
				console.log("Transaction ID:", response.txnId);
				const errorMsg = `Payment failed: ${response.errorMessage || "Unknown error"}`;
				setError(errorMsg);
				setIsErrorModalOpen(true);
				sessionStorage.setItem("paymentError", errorMsg);
			} else if (response.status === "cancel") {
				console.warn("⚠️ Payment cancelled by user");
				console.log("Transaction ID:", response.txnId);
				const errorMsg = "Payment was cancelled";
				setError(errorMsg);
				setIsErrorModalOpen(true);
			} else {
				console.error("❓ Unknown response status:", response.status);
				console.log("Full response:", response);
				const errorMsg = "Received an unexpected response from the payment gateway";
				setError(errorMsg);
				setIsErrorModalOpen(true);
			}
		} catch (error) {
			console.error("❌ Error processing response:", error);
			setError("Error processing payment response");
			setIsErrorModalOpen(true);
			setIsVerifying(false);
		} finally {
			setIsLoading(false);
			console.groupEnd();
		}
	}, [router]);

	// Set handler globally
	useEffect(() => {
		window.handleWorldlineResponse = handleResponse;
		return () => {
			delete window.handleWorldlineResponse;
		};
	}, [handleResponse]);

	// Payment initialization
	const initiatePayment = async () => {
		console.group("🚀 Payment Initialization");
		console.log("Current state:", { amount, isLoading, error, scriptsLoaded });

		if (!scriptsLoaded) {
			const errorMsg =
				"Payment processor is still initializing. Please try again in a moment.";
			console.warn("⚠️ Scripts not loaded:", errorMsg);
			setError(errorMsg);
			console.groupEnd();
			return;
		}

		const transactionAmount = Math.min(Math.max(amount, 1), 10);
		console.log("Transaction amount after validation:", transactionAmount);

		if (transactionAmount !== amount) {
			console.log("Adjusted amount to be within 1-10 INR range");
			setAmount(transactionAmount);
		}

		setIsLoading(true);
		setError(null);
		setIsErrorModalOpen(false);
		setVerificationResult(null);

		try {
			console.log("Fetching payment configuration...");
			const formData = new FormData();
			formData.append("amount", transactionAmount);
			formData.append("orderId", `myOrder`);
			const paymentConfig = getWorldlineCheckoutConfig(transactionAmount, {
				txnId: `TXN${Date.now()}`,
				customer: {
					id: "test_user_" + Math.floor(Math.random() * 1000),
					email: `test${Math.floor(Math.random() * 1000)}@example.com`,
					mobile: "98765" + Math.floor(10000 + Math.random() * 90000),
				},
			});
			console.log("Payment configuration res:", paymentConfig);

			console.log(
				"Initializing payment gateway with config:",
				JSON.stringify(
					{
						...paymentConfig,
						consumerData: {
							...paymentConfig.consumerData,
							token: "[HASHED]",
						},
					},
					null,
					2,
				),
			);

			console.group("🌐 Worldline Request Details");
			console.log(
				"Request URL: https://www.paynimo.com/paynimocheckout/checkout",
			);
			console.log("Request Method: POST");
			console.log("Request Headers:", {
				"Content-Type": "application/x-www-form-urlencoded",
				Accept: "application/json",
			});
			console.log("Request Payload (form data):", {
				...paymentConfig.consumerData,
				action: "payment",
				merchantId: paymentConfig.consumerData.merchantId,
				txnId: paymentConfig.consumerData.txnId,
				amount: paymentConfig.consumerData.items[0]?.amount,
			});
			console.log("paymentConfig before checkout", paymentConfig);
			console.groupEnd();
			window.$.pnCheckout(paymentConfig);
			console.log("✅ Payment gateway initialized successfully");
		} catch (error) {
			const errorMsg =
				error instanceof Error ? error.message : "Failed to initialize payment";
			console.error("❌ Payment initialization failed:", error);
			setError(errorMsg);
			setIsErrorModalOpen(true);
		} finally {
			console.groupEnd();
		}
	};

	const [manualTxnId, setManualTxnId] = useState("");
	const [manualDate, setManualDate] = useState("");

	const handleManualVerification = async () => {
		if (!manualTxnId) {
			alert("Please enter a Transaction ID");
			return;
		}

		setIsVerifying(true);
		setVerificationResult(null);
		setError(null);
		setIsErrorModalOpen(false);

		try {
			// If date is provided use it, otherwise use current date
			// Note: If using date input type="date", value is YYYY-MM-DD
			const dateToUse = manualDate ? new Date(manualDate) : new Date();

			const result = await verifyTransactionStatus(manualTxnId, dateToUse);

			setVerificationResult(result);
			sessionStorage.setItem("paymentVerificationResult", JSON.stringify(result));

			if (result.success) {
				// Also redirect on successful manual verification
				// router.push(`/verify-transaction?transactionId=${result.transactionId || manualTxnId}`);
				alert("Manual Verification Successful! Check logs below. Redirect disabled for debugging.");
			} else {
				const errorMsg = `Verification failed: ${result.errorMessage}`;
				setError(errorMsg);
				setIsErrorModalOpen(true);
			}
		} catch (error) {
			console.error("Manual verification error:", error);
			const errorMsg = error.message || "Manual verification failed";
			setError(errorMsg);
			setIsErrorModalOpen(true);
		} finally {
			setIsVerifying(false);
		}
	};

	// Setup handler again
	useEffect(() => {
		console.log("Setting up window.handleWorldlineResponse");
		window.handleWorldlineResponse = handleResponse;
		return () => {
			console.log("Cleaning up window.handleWorldlineResponse");
			delete window.handleWorldlineResponse;
		};
	}, [handleResponse]);

	// Load Worldline script
	const loadWorldlineScript = () => {
		return new Promise((resolve, reject) => {
			if (document.querySelector('script[src*="paynimocheckout"]')) {
				console.log("Worldline script already loaded");
				resolve();
				return;
			}

			const script = document.createElement("script");
			console.log("script 1", script);
			script.src =
				"https://www.paynimo.com/paynimocheckout/server/lib/checkout.js";
			script.async = true;
			script.onload = () => {
				console.log("Worldline script loaded successfully");
				setScriptsLoaded(true);
				resolve();
			};
			script.onerror = (error) => {
				console.error("Failed to load Worldline script:", error);
				setError("Failed to load payment processor. Please refresh the page.");
				setIsErrorModalOpen(true);
				reject(new Error("Failed to load Worldline script"));
			};
			document.body.appendChild(script);
		});
	};

	return (
		<>
			<Head>
				<title>Secure Payment | Zupper Commerce</title>
				<meta
					name="description"
					content="Complete your secure payment with Zupper Commerce"
				/>
				<meta
					name="viewport"
					content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
				/>
			</Head>

			{/* Error Modal Component */}
			<PaymentErrorModal
				isOpen={isErrorModalOpen}
				onClose={() => setIsErrorModalOpen(false)}
				errorMessage={error}
			/>

			<div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
				<div className="max-w-md mx-auto bg-white rounded-xl shadow-md overflow-hidden md:max-w-2xl p-6">
					<div className="text-center mb-8">
						<h1 className="text-2xl font-bold text-black mb-2">
							Secure Payment
						</h1>
						<p className="text-gray-600">
							Complete your payment using any of the available methods
						</p>
					</div>

					{error && (
						<div className="mb-6 p-4 bg-red-50 text-red-700 rounded-md">
							<p className="font-medium">Error:</p>
							<p>{error}</p>
							<button
								type="button"
								onClick={() => setError(null)}
								className="mt-2 text-sm text-red-600 hover:text-red-800"
							>
								Dismiss
							</button>
						</div>
					)}

					<div className="space-y-6">
						<div>
							<label
								htmlFor="payment-amount"
								className="block text-sm font-medium text-gray-700 mb-1"
							>
								Amount (₹)
							</label>
							<input
								type="number"
								id={useId()}
								min="1"
								max="10"
								step="0.01"
								value={amount}
								onChange={(e) => setAmount(parseFloat(e.target.value) || 1)}
								className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-black"
								placeholder="Enter amount between 1-10"
								disabled={isLoading}
							/>
							<p className="mt-1 text-sm text-gray-500">
								Test amount range: ₹1 - ₹10
							</p>
						</div>

						<div className="mt-6">
							<button
								type="button"
								onClick={initiatePayment}
								disabled={isLoading || isVerifying || !scriptsLoaded}
								className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${isLoading || isVerifying || !scriptsLoaded
										? "bg-blue-400 cursor-not-allowed"
										: "bg-blue-600 hover:bg-blue-700"
									} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
							>
								{isVerifying
									? "Verifying Payment..."
									: isLoading
										? "Processing..."
										: "Proceed to Pay"}
							</button>
						</div>

						{/* Verification Result Display */}
						{verificationResult && (
							<div className={`mt-6 p-4 rounded-md border ${verificationResult.success ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
								<h3 className={`text-lg font-medium mb-2 ${verificationResult.success ? "text-green-800" : "text-red-800"}`}>
									{verificationResult.success ? "Verification Successful" : "Verification Failed"}
								</h3>
								<div className="text-sm space-y-2 text-black">
									<p><span className="font-semibold">Status Code:</span> {verificationResult.statusCode}</p>
									<p><span className="font-semibold">Message:</span> {verificationResult.statusMessage}</p>
									<p><span className="font-semibold">Transaction ID:</span> {verificationResult.transactionId}</p>
									{verificationResult.amount && (
										<p><span className="font-semibold">Amount:</span> ₹{verificationResult.amount}</p>
									)}
								</div>

								<div className="mt-4 text-black">
									<p className="text-xs text-gray-500 mb-1 font-semibold uppercase">Raw Response:</p>
									<pre className="bg-gray-800 text-gray-100 p-3 rounded text-xs overflow-x-auto whitespace-pre-wrap">
										{JSON.stringify(verificationResult.rawResponse, null, 2)}
									</pre>
								</div>
							</div>
						)}

						<div className="mt-4 text-center text-sm text-gray-500">
							<p>Secure payment powered by Worldline</p>
						</div>
					</div>

					{/* Debug Log Section */}
					{rawResponseLog && (
						<div className="mt-8 pt-6 border-t border-gray-200">
							<h3 className="text-lg font-medium text-gray-900 mb-4 text-center text-black">Debug: Raw Payment Response</h3>
							<div className="bg-gray-900 text-green-400 p-4 rounded-md text-xs font-mono overflow-auto max-h-96">
								<pre>{JSON.stringify(rawResponseLog, null, 2)}</pre>
							</div>
							<div className="mt-2 text-center">
								<button
									onClick={() => {
										setRawResponseLog(null);
										sessionStorage.removeItem("paymentRawResponse");
									}}
									className="text-xs text-red-500 hover:text-red-700 underline"
								>
									Clear Logs
								</button>
							</div>
						</div>
					)}

					{/* Manual Verification Section */}
					<div className="mt-8 pt-6 border-t border-gray-200">
						<h3 className="text-lg font-medium text-gray-900 mb-4 text-center text-black">Manual Verification</h3>
						<div className="space-y-4">
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-1">Transaction ID</label>
								<input
									type="text"
									value={manualTxnId}
									onChange={(e) => setManualTxnId(e.target.value)}
									className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-500 focus:border-gray-500 text-black"
									placeholder="Enter Transaction ID (e.g. 439937277)"
								/>
							</div>
							<div>
								<label className="block text-sm font-medium text-gray-700 mb-1">Date (Optional)</label>
								<input
									type="date"
									value={manualDate}
									onChange={(e) => setManualDate(e.target.value)}
									className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-gray-500 focus:border-gray-500 text-black"
								/>
								<p className="text-xs text-gray-500 mt-1">Leave empty to use current date</p>
							</div>
							<button
								type="button"
								onClick={handleManualVerification}
								disabled={isVerifying || !manualTxnId}
								className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${isVerifying || !manualTxnId
										? "bg-gray-400 cursor-not-allowed"
										: "bg-gray-800 hover:bg-gray-900"
									} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500`}
							>
								{isVerifying ? "Verifying..." : "Verify Manually"}
							</button>
						</div>
					</div>
				</div>
			</div>

			<Script
				src="https://code.jquery.com/jquery-3.6.0.min.js"
				strategy="lazyOnload"
				onLoad={() => {
					console.log("jQuery loaded successfully");
					loadWorldlineScript().catch(console.error);
				}}
				onError={(e) => {
					console.error("Failed to load jQuery:", e);
					setError(
						"Failed to load payment processor. Please refresh the page.",
					);
				}}
			/>
		</>
	);
}
