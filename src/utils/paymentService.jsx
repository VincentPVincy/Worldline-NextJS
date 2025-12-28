// src/utils/paymentService.js
import crypto from "crypto";

// Live Environment Configuration
const PAYMENT_CONFIG = {
	// Merchant Configuration
	merchantId: process.env.merchantId, // Live Merchant ID 
	salt: process.env.salt, // Encryption Key from Worldline

	// API Configuration
	deviceId: "WEBSH2", // Using SHA-512 algorithm (WEBSH1 for SHA-256)
	returnUrl: `${process.env.returnUrl}`,
	paymentMode: "all",
	currency: "INR",

	// Live Environment Flags
	testMode: false,

	// UI Configuration
	primaryColor: "#101641",
	secondaryColor: "#fff",
	buttonBgColor: "#f58220",
	buttonTextColor: "#FFFFFF",

	// Default Consumer Data
	defaultConsumer: {
		id: process.env.defaultConsumerId,
		email: process.env.defaultConsumerEmail,
		mobile: process.env.defaultConsumerMobile,
		name: process.env.defaultConsumerName,
	},
};

// Generate a unique transaction ID
export const generateTransactionId = () => {
	return `TXN${Date.now()}`;
};

// Payment response shape (doc only, no types here)
/**
 * @typedef {Object} PaymentResponse
 * @property {Object} paymentMethod
 * @property {Object} paymentMethod.paymentTransaction
 * @property {string} paymentMethod.paymentTransaction.statusCode
 * @property {string} [paymentMethod.paymentTransaction.statusMessage]
 * @property {string} [paymentMethod.paymentTransaction.txnId]
 * @property {string} [status]
 * @property {string} [txnId]
 */

/**
 * @deprecated Use getWorldlineCheckoutConfig instead
 */
export const getPaymentConfig = (txnId, amount) => {
	return getWorldlineCheckoutConfig(amount, { txnId });
};

/**
 * Generates a hash for Worldline Checkout
 * @param {Object} params
 * @returns {string}
 */
export const generateWorldlineHash = (params) => {
	const formattedAmount =
		typeof params.amount === "number"
			? params.amount.toFixed(2)
			: parseFloat(params.amount).toFixed(2);

	const hashString = [
		params.merchantId,
		params.txnId,
		formattedAmount,
		params.accountNo || "",
		params.consumerId,
		params.consumerMobileNo,
		params.consumerEmailId,
		params.debitStartDate || "",
		params.debitEndDate || "",
		params.maxAmount || "",
		params.amountType || "",
		params.frequency || "",
		params.cardNumber || "",
		params.expMonth || "",
		params.expYear || "",
		params.cvvCode || "",
		PAYMENT_CONFIG.salt,
	].join("|");

	if (process.env.NODE_ENV === "development") {
		console.log("Worldline Hash String (before hashing):", hashString);
	}

	const hash = crypto
		.createHash("sha512")
		.update(hashString, "utf8")
		.digest("hex")
		.toLowerCase();

	return hash;
};

/**
 * Internal helper: logs request details
 * @param {Object} config
 */
const logWorldlineRequest = (config) => {
	console.group("🌐 Worldline Request Details");
	console.log(
		"Request URL:",
		"https://www.paynimo.com/paynimocheckout/checkout",
	);
	console.log("Request Method:", "POST");
	console.log("Request Headers:", {
		"Content-Type": "application/x-www-form-urlencoded",
		Accept: "application/json",
	});

	const formData = {
		merchantId: config.consumerData.merchantId,
		txnId: config.consumerData.txnId,
		amount: (config.consumerData.items?.[0] || {}).amount || "0.00",
		consumerId: config.consumerData.consumerId,
		consumerMobileNo: config.consumerData.consumerMobileNo,
		consumerEmailId: config.consumerData.consumerEmailId,
		returnUrl: config.consumerData.returnUrl,
		paymentMode: config.consumerData.paymentMode,
		currency: config.consumerData.currency,
		deviceId: config.consumerData.deviceId,
		txnType: config.consumerData.txnType,
		token: "[HASHED_TOKEN]",
		responseHandler: "handleWorldlineResponse",
	};

	console.log("Form Data (for Node.js API):", formData);

	console.log("\n🔑 How to generate the token in Node.js:");
	console.log(
		`const crypto = require('crypto');

function generateWorldlineHash(params) {
  const { merchantId, txnId, amount, consumerId, consumerMobileNo, consumerEmailId } = params;
  const salt = 'YOUR_SALT_HERE'; // Replace with your actual salt
  
  const inputString = [
    merchantId,
    txnId,
    amount,
    consumerId,
    consumerMobileNo,
    consumerEmailId,
    salt
  ].join('|');
  
  return crypto.createHash('sha512').update(inputString).digest('hex');
}`,
	);

	console.log("\n🔗 Complete Request URL (for reference):");
	console.log("https://www.paynimo.com/paynimocheckout/checkout");

	console.log(
		"\n🔒 Complete Config (sensitive data masked):",
		JSON.stringify(
			{
				...config,
				consumerData: {
					...config.consumerData,
					token: "[HASHED]",
					responseHandler:
						typeof config.consumerData.responseHandler === "function"
							? "function() {...}"
							: config.consumerData.responseHandler,
				},
			},
			null,
			2,
		),
	);
	console.groupEnd();

	return config;
};

/**
 * Build Worldline checkout config
 * @param {number} amount
 * @param {Object} options
 */
export const getWorldlineCheckoutConfig = (amount, options = {}) => {
	console.group("🔄 getWorldlineCheckoutConfig - Start");
	console.log("Input amount:", amount);
	console.log("Input options:", JSON.stringify(options, null, 2));

	try {
		const txnId = options.txnId || `TXN${Date.now()}`;
		console.log("Generated txnId:", txnId);

		const customer = {
			id:
				(options.customer && options.customer.id) ||
				PAYMENT_CONFIG.defaultConsumer.id,
			email:
				(options.customer && options.customer.email) ||
				PAYMENT_CONFIG.defaultConsumer.email,
			mobile:
				(options.customer && options.customer.mobile) ||
				PAYMENT_CONFIG.defaultConsumer.mobile,
			name:
				(options.customer && options.customer.name) ||
				PAYMENT_CONFIG.defaultConsumer.name,
		};
		console.log("Customer data:", JSON.stringify(customer, null, 2));

		const items =
			options.items && options.items.length
				? options.items.map((item) => ({
					itemId: "First",
					amount: item.amount.toFixed(2),
					comAmt: "0.00",
				}))
				: [
					{
						itemId: "First",
						amount: amount.toFixed(2),
						comAmt: "0.00",
					},
				];

		const totalAmount = items.reduce(
			(sum, item) => sum + parseFloat(item.amount),
			0,
		);
		console.log("Calculated total amount:", totalAmount);

		console.log("Generating hash with params:", {
			merchantId: PAYMENT_CONFIG.merchantId,
			txnId,
			amount: totalAmount,
			consumerId: customer.id,
			consumerMobileNo: customer.mobile,
			consumerEmailId: customer.email,
		});

		const token = generateWorldlineHash({
			merchantId: PAYMENT_CONFIG.merchantId,
			txnId: txnId,
			amount: totalAmount,
			consumerId: customer.id,
			consumerMobileNo: customer.mobile,
			consumerEmailId: customer.email,
			accountNo: "",
			debitStartDate: "",
			debitEndDate: "",
			maxAmount: "",
			amountType: "",
			frequency: "",
			cardNumber: "",
			expMonth: "",
			expYear: "",
			cvvCode: "",
		});

		console.log(
			"Generated token (first 10 chars):",
			token.substring(0, 10) + "...",
		);

		// Dynamic return URL to handle localhost/dev environments correctly
		// Prevents redirecting to the hardcoded production URL if env var is missing
		// This helps ensure the client-side responseHandler is prioritized or at least redirects back to the same page
		const currentReturnUrl = typeof window !== "undefined"
			? `${window.location.origin}/api/payment-callback`
			: PAYMENT_CONFIG.returnUrl;

		console.log("Using returnUrl:", currentReturnUrl);

		const config = {
			features: {
				showPGResponseMsg: true,
				enableAbortResponse: true,
				enableExpressPay: true,
				enableMerTxnDetails: true, // Enabled to potentially get more details
				showLoader: true,
				payDetailsAtMerchantEnd: false,
				enableInstrumentDeRegistration: true,
			},
			consumerData: {
				deviceId: PAYMENT_CONFIG.deviceId,
				token,
				returnUrl: currentReturnUrl,
				responseHandler: "handleWorldlineResponse",
				paymentMode: "all",
				// paymentMode: options.paymentMode || PAYMENT_CONFIG.paymentMode,
				merchantId: PAYMENT_CONFIG.merchantId,
				merchantLogoUrl:
					process.env.merchantLogoUrl,
				merchantMsg: "Secure payment powered by Worldline",
				disclaimerMsg: "Your payment is secure and encrypted",
				currency: PAYMENT_CONFIG.currency,
				consumerId: customer.id,
				consumerMobileNo: customer.mobile,
				consumerEmailId: customer.email,
				txnId,
				txnType: "SALE",
				txnSubType: "DEBIT",
				items,
				cartDescription: `Payment for order ${txnId}`,
				customStyle: {
					PRIMARY_COLOR_CODE:
						(options.customStyle && options.customStyle.primaryColor) ||
						PAYMENT_CONFIG.primaryColor,
					SECONDARY_COLOR_CODE:
						(options.customStyle && options.customStyle.secondaryColor) ||
						PAYMENT_CONFIG.secondaryColor,
					BUTTON_COLOR_CODE_1:
						(options.customStyle && options.customStyle.buttonBgColor) ||
						PAYMENT_CONFIG.buttonBgColor,
					BUTTON_COLOR_CODE_2:
						(options.customStyle && options.customStyle.buttonTextColor) ||
						PAYMENT_CONFIG.buttonTextColor,
				},
			},
		};

		if (process.env.NODE_ENV === "development") {
			console.log(
				"Worldline Checkout Config:",
				JSON.stringify(
					{
						...config,
						consumerData: {
							...config.consumerData,
							token: "[HASHED]",
						},
					},
					null,
					2,
				),
			);
		}

		console.groupEnd();
		logWorldlineRequest(config);
		return config;
	} catch (error) {
		console.error("❌ Error generating Worldline Checkout config:", error);
		console.groupEnd();
		throw new Error("Failed to generate payment configuration");
	}
};

/**
 * Handles the Worldline payment response
 * @param {PaymentResponse|string} response
 */
export const handleWorldlineResponse = (response) => {
	console.group("🔄 handleWorldlineResponse - Start");

	try {
		let parsedResponse;

		if (typeof response === "string") {
			console.log("Received string response, parsing JSON...");
			parsedResponse = JSON.parse(response);
		} else {
			parsedResponse = response;
		}

		console.log("Payment Response:", JSON.stringify(parsedResponse, null, 2));

		if (!parsedResponse) {
			console.error("❌ Empty response received from payment gateway");
			return;
		}

		console.log("Response status:", parsedResponse.status);

		if (parsedResponse.status === "success") {
			console.log("✅ Transaction successful");
			console.log("Transaction ID:", parsedResponse.txnId);
			console.log("Amount:", parsedResponse.amount);
			console.log("Payment Mode:", parsedResponse.paymentMode);
		} else if (parsedResponse.status === "failure") {
			console.error("❌ Transaction failed");
			console.log("Error Code:", parsedResponse.errorCode);
			console.log("Error Message:", parsedResponse.errorMessage);
			console.log("Transaction ID:", parsedResponse.txnId);
		} else if (parsedResponse.status === "cancel") {
			console.warn("⚠️ Transaction cancelled by user");
			console.log("Transaction ID:", parsedResponse.txnId);
		} else {
			console.warn("⚠️ Unknown response status:", parsedResponse.status);
		}

		if (typeof window !== "undefined" && window.handleWorldlineResponse) {
			console.log("Calling window.handleWorldlineResponse");
			window.handleWorldlineResponse(parsedResponse);
		} else {
			console.warn("window.handleWorldlineResponse not found");
		}
	} catch (error) {
		console.error("❌ Error processing payment response:", error);
		console.error("Original response:", response);
	} finally {
		console.groupEnd();
	}
};

/**
 * Initializes the Worldline Checkout script
 * @param {(response: any) => void} callback
 * @returns {Promise<void>}
 */
export const initWorldlineCheckout = (callback) => {
	return new Promise((resolve, reject) => {
		if (typeof window !== "undefined" && window.pnCheckout) {
			resolve();
			return;
		}

		if (typeof window !== "undefined") {
			window.handleWorldlineResponse = (response) => {
				try {
					callback(response);
				} catch (error) {
					console.error("Error in Worldline response handler:", error);
				}
			};
		}

		const script = document.createElement("script");
		script.src =
			"https://www.paynimo.com/Paynimocheckout/server/lib/checkout/checkout.min.js";
		script.async = true;

		script.onload = () => {
			resolve();
		};

		script.onerror = () => {
			reject(new Error("Failed to load Worldline Checkout script"));
		};

		if (typeof window !== "undefined" && !window.jQuery) {
			const jqueryScript = document.createElement("script");
			jqueryScript.src =
				"https://www.paynimo.com/paynimocheckout/client/lib/jquery.min.js";
			jqueryScript.onload = () => document.body.appendChild(script);
			jqueryScript.onerror = () => reject(new Error("Failed to load jQuery"));
			document.body.appendChild(jqueryScript);
		} else {
			document.body.appendChild(script);
		}
	});
};

/**
 * Opens the Worldline Checkout popup
 * @param {Object} config
 * @returns {Promise<{success: boolean; message: string}>}
 */
/**
 * Opens the Worldline Checkout popup
 * @param {Object} config
 * @returns {Promise<{success: boolean; message: string}>}
 */
/**
 * Opens the Worldline Checkout popup
 * @param {Object} config - Configuration for the checkout
 * @returns {Promise<{success: boolean, message: string, error?: Error}>}
 */
export const openWorldlineCheckout = async (config) => {
	try {
		await initWorldlineCheckout(() => {
			// Callback placeholder, handled separately
		});

		if (typeof window !== "undefined" && window.pnCheckout) {
			window.pnCheckout(config);
			return {
				success: true,
				message: "Checkout opened successfully",
			};
		} else {
			throw new Error("Worldline Checkout is not available");
		}
	} catch (error) {
		console.error("Error in openWorldlineCheckout:", error);
		return {
			success: false,
			message: error.message || 'Failed to open checkout',
			error: error
		};
	}
};

/**
 * Formats a date object to "DD-MM-YYYY" string
 * @param {Date} date 
 * @returns {string}
 */
const formatDateForWorldline = (date) => {
	const d = new Date(date);
	const day = String(d.getDate()).padStart(2, '0');
	const month = String(d.getMonth() + 1).padStart(2, '0');
	const year = d.getFullYear();
	return `${day}-${month}-${year}`;
};

/**
 * Verifies the transaction status using Worldline's Dual Verification API
 * @param {string} token - Worldline transaction token/ID from the success response
 * @param {Date|string} transactionDate - Date of transaction (Date object or DD-MM-YYYY string)
 * @returns {Promise<Object>} - Verification response
 */
/**
 * Verifies the transaction status using Worldline's Dual Verification API
 * Proxies the request through our own Next.js API route to avoid CORS errors.
 * 
 * @param {string} token - Worldline transaction token/ID from the success response
 * @param {Date|string} transactionDate - Date of transaction (Date object or DD-MM-YYYY string)
 * @returns {Promise<Object>} - Verification response
 */
export const verifyTransactionStatus = async (token, transactionDate) => {
	console.group("🔍 verifyTransactionStatus - Start");
	try {
		if (!token) {
			throw new Error("Transaction token is required for verification");
		}

		// Format date if it's a Date object, otherwise assume it's already "DD-MM-YYYY"
		const formattedDate = transactionDate instanceof Date
			? formatDateForWorldline(transactionDate)
			: (transactionDate || formatDateForWorldline(new Date()));

		console.log("Verifying transaction via API Route:", { token, date: formattedDate });

		// Call our own API route instead of Worldline directly
		const response = await fetch(`${process.env.apiBase}/api/verify-payment`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				token,
				transactionDate: formattedDate
			}),
		});

		if (!response.ok) {
			const errorData = await response.json().catch(() => ({}));
			throw new Error(errorData.errorMessage || `HTTP error! status: ${response.status}`);
		}

		const data = await response.json();
		console.log("Verification Response from API:", JSON.stringify(data, null, 2));

		// Check for success status code "0300"
		const paymentTxn = data.paymentMethod?.paymentTransaction;
		const isSuccess = paymentTxn?.statusCode === '0300';

		return {
			success: isSuccess,
			verified: true,
			statusCode: paymentTxn?.statusCode,
			statusMessage: paymentTxn?.statusMessage || data.errorMessage,
			transactionId: paymentTxn?.identifier,
			merchantTransactionId: data.merchantTransactionIdentifier,
			amount: paymentTxn?.amount,
			errorMessage: paymentTxn?.errorMessage,
			rawResponse: data,
		};
	} catch (error) {
		console.error("❌ Error verifying transaction status:", error);
		return {
			success: false,
			verified: false,
			errorMessage: error.message || "Failed to verify transaction status",
			rawError: error,
		};
	} finally {
		console.groupEnd();
	}
};
