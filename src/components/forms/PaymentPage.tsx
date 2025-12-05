"use client";

import React, { useState, useEffect } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
  PaymentElement,
} from "@stripe/react-stripe-js";
import { formatCurrency } from "@/lib/utils";

// Initialize Stripe - replace with your publishable key
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "pk_test_placeholder"
);

interface PaymentPageProps {
  formData: any;
  onBack: () => void;
  onSuccess: () => void;
}

const CheckoutForm: React.FC<{
  deposit: number;
  onSuccess: () => void;
  onError: (error: string) => void;
}> = ({ deposit, onSuccess, onError }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [linkExpanded, setLinkExpanded] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Simulate payment for now
      setTimeout(() => {
        setLoading(false);
        onSuccess();
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Payment failed. Please try again.");
      setLoading(false);
      onError(err.message || "Payment failed. Please try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Secure checkout with Link */}
      <div
        className="bg-green-900/20 border border-green-500 rounded-lg p-4 cursor-pointer"
        onClick={() => setLinkExpanded(!linkExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 text-green-400"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-green-400 font-medium">
              Secure, fast checkout with Link
            </span>
          </div>
          <svg
            className={`w-5 h-5 text-green-400 transition-transform ${
              linkExpanded ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>

      {/* Card Number */}
      <div>
        <label className="block text-sm font-medium mb-2">Card number</label>
        <div className="relative">
          <input
            type="text"
            placeholder="1234 1234 1234 1234"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            maxLength={19}
          />
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex gap-2">
            <div className="w-8 h-5 bg-orange-500 rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">MC</span>
            </div>
            <div className="w-8 h-5 bg-blue-600 rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">V</span>
            </div>
            <div className="w-8 h-5 bg-blue-500 rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">AE</span>
            </div>
            <div className="w-8 h-5 bg-red-600 rounded flex items-center justify-center">
              <span className="text-white text-xs font-bold">UP</span>
            </div>
          </div>
        </div>
      </div>

      {/* Expiration and Security Code */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">
            Expiration date
          </label>
          <input
            type="text"
            placeholder="MM / YY"
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            maxLength={5}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">
            Security code
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="CVC"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 pr-12"
              maxLength={4}
            />
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <svg
                className="w-6 h-4 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Country */}
      <div>
        <label className="block text-sm font-medium mb-2">Country</label>
        <select
          id="country-select"
          aria-label="Select Country"
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
        >
          <option value="PK">Pakistan</option>
          <option value="CA">Canada</option>
          <option value="US">United States</option>
        </select>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500 rounded-lg p-4">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || loading}
        className="w-full bg-blue-600 text-white px-8 py-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-lg"
      >
        {loading ? "Processing..." : `Pay ${formatCurrency(deposit)}`}
      </button>

      <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path
            fillRule="evenodd"
            d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
            clipRule="evenodd"
          />
        </svg>
        <span>Payment secured by Stripe</span>
      </div>
    </form>
  );
};

const PaymentPage: React.FC<PaymentPageProps> = ({
  formData,
  onBack,
  onSuccess,
}) => {
  const [error, setError] = useState("");
  const deposit =
    formData.deposit || (formData.total ? formData.total * 0.5 : 0);
  const total = formData.total || 0;

  // Testimonial data
  const testimonial = {
    text: "I absolutely loved this service! I'm not from the area, so having the artist come to you was very convenient. They did an amazing job and we felt so pampered! Our makeup and hair was lovely and lasted!",
    author: "Jenna Proulx",
    avatar:
      "https://ui-avatars.com/api/?name=Jenna+Proulx&background=ec4899&color=fff",
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Back Button */}
        <div className="mb-6">
          <button
            type="button"
            onClick={onBack}
            className="bg-gray-800 border border-gray-700 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
          >
            ← Back
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Payment Form */}
          <div>
            <Elements stripe={stripePromise}>
              <CheckoutForm
                deposit={deposit}
                onSuccess={onSuccess}
                onError={setError}
              />
            </Elements>
          </div>

          {/* Right Column - Order Summary & Testimonial */}
          <div className="space-y-6">
            {/* Order Summary */}
            <div className="bg-gray-900 p-6 rounded-lg">
              <div className="space-y-4">
                <div>
                  <p className="text-gray-400 text-sm">
                    Makeup by Nida & Team Deposit
                  </p>
                  <p className="text-2xl font-bold mt-1">
                    {formatCurrency(deposit)}
                  </p>
                </div>
                <div className="border-t border-gray-700 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold">Total</span>
                    <span className="text-lg font-semibold">
                      {formatCurrency(deposit)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Testimonial */}
            <div className="bg-gray-900 p-6 rounded-lg">
              <p className="text-gray-300 italic mb-4">"{testimonial.text}"</p>
              <div className="flex items-center gap-3">
                <img
                  src={testimonial.avatar}
                  alt={testimonial.author}
                  className="w-10 h-10 rounded-full"
                />
                <span className="text-white font-medium">
                  {testimonial.author}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
