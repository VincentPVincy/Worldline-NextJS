"use client";

import { useEffect, useState } from "react";

/**
 * Modal to display payment error messages.
 * Automatically dismisses after `autoDismissDuration` ms if provided.
 */
export default function PaymentErrorModal({ 
  isOpen, 
  onClose, 
  errorMessage, 
  autoDismissDuration = 5000 
}) {
  const [timeLeft, setTimeLeft] = useState(autoDismissDuration / 1000);

  useEffect(() => {
    if (!isOpen || !autoDismissDuration) return;

    // Reset timer
    setTimeLeft(autoDismissDuration / 1000);

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onClose(); // Auto close
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, autoDismissDuration, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm transition-opacity">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden transform transition-all scale-100">
        <div className="p-6">
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
            <svg
              className="w-6 h-6 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-center text-gray-900 mb-2">
            Payment Failed
          </h3>
          <p className="text-center text-gray-600 mb-6">
            {errorMessage || "An unexpected error occurred while processing your payment."}
          </p>
          
          <button
            onClick={onClose}
            className="w-full py-3 px-4 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            Close ({timeLeft}s)
          </button>
        </div>
      </div>
    </div>
  );
}
