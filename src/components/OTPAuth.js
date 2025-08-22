import React, { useState, useEffect, useRef } from "react";
import LoadingSpinner from "./LoadingSpinner";
import Alert from "./Alert";

const OTPAuth = ({ phoneNumber, onSuccess, onBack }) => {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [resendTimer, setResendTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);

  // Timer for resend OTP
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => {
        setResendTimer(resendTimer - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [resendTimer]);

  // Auto-focus first input
  useEffect(() => {
    if (inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, []);

  // Handle OTP input change
  const handleOtpChange = (index, value) => {
    if (value.length > 1) return; // Only allow single digit

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle backspace
  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Handle paste
  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text");
    const digits = pastedData.replace(/\D/g, "").slice(0, 6);

    const newOtp = [...otp];
    for (let i = 0; i < digits.length; i++) {
      newOtp[i] = digits[i];
    }
    setOtp(newOtp);

    // Focus last filled input
    const lastIndex = Math.min(digits.length - 1, 5);
    inputRefs.current[lastIndex]?.focus();
  };

  // Verify OTP
  const verifyOtp = async () => {
    const otpString = otp.join("");
    if (otpString.length !== 6) {
      setError("Please enter complete 6-digit OTP");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Simulate OTP verification API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // For demo purposes, accept these OTPs:
      // 123456 - Success
      // 111111 - Success
      // Others - Fail after 2 seconds
      if (otpString === "123456" || otpString === "111111") {
        setSuccess("OTP verified successfully! Logging you in...");
        setTimeout(() => {
          onSuccess({
            phone: phoneNumber,
            name: phoneNumber.replace(/^\+88/, ""), // Remove country code for display
            isVerified: true,
          });
        }, 1500);
      } else {
        throw new Error("Invalid OTP. Please try again.");
      }
    } catch (err) {
      setError(err.message || "Failed to verify OTP");
      // Clear OTP on error
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const resendOtp = async () => {
    if (!canResend) return;

    setLoading(true);
    setError(null);

    try {
      // Simulate resend API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setSuccess(`OTP sent to ${phoneNumber}`);
      setResendTimer(30);
      setCanResend(false);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError("Failed to resend OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Clear alerts after 5 seconds
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Back Button */}
        <button
          onClick={onBack}
          disabled={loading}
          className="mb-6 text-gray-600 hover:text-gray-800 flex items-center space-x-2 transition-colors"
        >
          <i className="fas fa-arrow-left"></i>
          <span>Back to Login</span>
        </button>

        {/* OTP Card */}
        <div className="bg-white rounded-2xl card-shadow overflow-hidden">
          {/* Header */}
          <div className="px-6 py-8 bg-gradient-to-r from-green-50 to-emerald-50 text-center">
            <div className="w-20 h-20 bg-whatsapp-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fab fa-whatsapp text-white text-3xl"></i>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              Verify Your Phone
            </h2>
            <p className="text-gray-600">We've sent a 6-digit code to</p>
            <p className="font-semibold text-whatsapp-primary text-lg">
              {phoneNumber}
            </p>
          </div>

          {/* OTP Form */}
          <div className="p-8">
            {/* Alerts */}
            {error && (
              <Alert
                type="error"
                message={error}
                onClose={() => setError(null)}
                className="mb-6"
              />
            )}

            {success && (
              <Alert
                type="success"
                message={success}
                onClose={() => setSuccess(null)}
                className="mb-6"
              />
            )}

            {/* OTP Inputs */}
            <div className="mb-8">
              <label className="block text-sm font-medium text-gray-700 mb-4 text-center">
                Enter 6-digit verification code
              </label>
              <div className="flex justify-center space-x-3">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (inputRefs.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength="1"
                    value={digit}
                    onChange={(e) =>
                      handleOtpChange(index, e.target.value.replace(/\D/g, ""))
                    }
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    onPaste={handlePaste}
                    disabled={loading}
                    className="w-12 h-12 text-center text-xl font-semibold border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-whatsapp-primary focus:border-transparent disabled:bg-gray-100 transition-colors"
                  />
                ))}
              </div>
            </div>

            {/* Demo Info */}
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-xl">
              <p className="text-blue-800 text-sm text-center">
                <i className="fas fa-info-circle mr-2"></i>
                <strong>Demo Mode:</strong> Use{" "}
                <code className="bg-blue-200 px-1 rounded">123456</code> or{" "}
                <code className="bg-blue-200 px-1 rounded">111111</code> as OTP
              </p>
            </div>

            {/* Verify Button */}
            <button
              onClick={verifyOtp}
              disabled={loading || otp.join("").length !== 6}
              className="w-full py-4 bg-whatsapp-primary hover:bg-whatsapp-secondary disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-semibold text-lg transition-all duration-200 flex items-center justify-center space-x-2 hover:shadow-lg"
            >
              {loading ? (
                <LoadingSpinner size="small" color="white" />
              ) : (
                <>
                  <i className="fas fa-check-circle"></i>
                  <span>Verify OTP</span>
                </>
              )}
            </button>

            {/* Resend OTP */}
            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600 mb-2">
                Didn't receive the code?
              </p>
              {canResend ? (
                <button
                  onClick={resendOtp}
                  disabled={loading}
                  className="text-whatsapp-primary hover:text-whatsapp-secondary font-medium transition-colors"
                >
                  Resend OTP
                </button>
              ) : (
                <p className="text-gray-500">
                  Resend available in {resendTimer}s
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Help Text */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500">
            Make sure your phone is connected to the internet and WhatsApp is
            installed
          </p>
        </div>
      </div>
    </div>
  );
};

export default OTPAuth;
