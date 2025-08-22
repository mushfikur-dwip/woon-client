import React, { useState } from "react";
import { apiService } from "../services/api";
import LoadingSpinner from "./LoadingSpinner";
import Alert from "./Alert";

const LoginSignupPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [step, setStep] = useState("form"); // 'form', 'verify-email', 'verify-phone'

  // Form states
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    otp: "",
  });

  // Clear alerts after 5 seconds
  React.useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const validateForm = () => {
    if (!isLogin) {
      if (!formData.name.trim()) {
        setError("Name is required");
        return false;
      }
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match");
        return false;
      }
      if (formData.password.length < 6) {
        setError("Password must be at least 6 characters");
        return false;
      }
    }

    if (!formData.email.trim()) {
      setError("Email is required");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return false;
    }

    if (!formData.password.trim()) {
      setError("Password is required");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!validateForm()) return;

    setLoading(true);

    try {
      if (isLogin) {
        // Login
        const result = await apiService.login(
          formData.email,
          formData.password
        );

        if (result.success) {
          setSuccess("Login successful! Redirecting to dashboard...");

          // Store user data and API key
          localStorage.setItem("user", JSON.stringify(result.user));

          // Set API key in localStorage for API service
          const apiKey = result.userApiKey || result.defaultApiKey;
          if (apiKey) {
            localStorage.setItem("apiKey", apiKey);
          }

          setTimeout(() => {
            onLogin(result.user, apiKey);
          }, 1500);
        } else {
          setError(result.message || "Login failed");
        }
      } else {
        // Register
        const result = await apiService.register({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        });

        if (result.success) {
          setSuccess(
            "Registration initiated! Please check your email for OTP."
          );
          setStep("verify-email");
        } else {
          setError(result.message || "Registration failed");
        }
      }
    } catch (error) {
      console.error("Auth error:", error);
      setError(error.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailVerification = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.otp.trim()) {
      setError("OTP is required");
      return;
    }

    setLoading(true);

    try {
      const result = await apiService.verifyEmail(formData.email, formData.otp);

      if (result.success) {
        setSuccess("Email verified successfully! Registration completed.");

        // Store user data and API key
        localStorage.setItem("user", JSON.stringify(result.user));

        // Set API key in localStorage for API service
        const apiKey = result.userApiKey || result.defaultApiKey;
        if (apiKey) {
          localStorage.setItem("apiKey", apiKey);
        }

        setTimeout(() => {
          onLogin(result.user, apiKey);
        }, 1500);
      } else {
        setError(result.message || "Email verification failed");
      }
    } catch (error) {
      console.error("Email verification error:", error);
      setError(error.message || "Email verification failed");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    setSuccess(null);
    setStep("form");
    setFormData({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      otp: "",
    });
  };

  if (step === "verify-email") {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl card-shadow p-8">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <i className="fas fa-envelope text-blue-600 text-2xl"></i>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Verify Your Email
              </h2>
              <p className="text-gray-600">
                We sent an OTP to <strong>{formData.email}</strong>
              </p>
              <p className="text-sm text-orange-600 mt-2">
                <strong>Note:</strong> For demo purposes, check the server
                console for the OTP code.
              </p>
            </div>

            {error && <Alert type="error" message={error} className="mb-6" />}
            {success && (
              <Alert type="success" message={success} className="mb-6" />
            )}

            <form onSubmit={handleEmailVerification} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP
                </label>
                <input
                  type="text"
                  name="otp"
                  value={formData.otp}
                  onChange={handleInputChange}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-lg font-mono"
                  maxLength="6"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 px-4 rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <LoadingSpinner size="small" color="white" />
                ) : (
                  <>
                    <i className="fas fa-check"></i>
                    <span>Verify Email</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => setStep("form")}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                ← Back to Registration
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl card-shadow p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-whatsapp-primary rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="fab fa-whatsapp text-white text-3xl"></i>
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              {isLogin ? "Welcome Back!" : "Create Account"}
            </h2>
            <p className="text-gray-600">
              {isLogin
                ? "Sign in to access your WhatsApp dashboard"
                : "Get started with your WhatsApp business automation"}
            </p>
          </div>

          {error && <Alert type="error" message={error} className="mb-6" />}
          {success && (
            <Alert type="success" message={success} className="mb-6" />
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required={!isLogin}
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Enter your email"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Enter your password"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                minLength={6}
              />
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirm Password
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="Confirm your password"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required={!isLogin}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-whatsapp-primary hover:bg-whatsapp-secondary disabled:bg-gray-400 text-white py-3 px-4 rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
            >
              {loading ? (
                <LoadingSpinner size="small" color="white" />
              ) : (
                <>
                  <i
                    className={`fas ${
                      isLogin ? "fa-sign-in-alt" : "fa-user-plus"
                    }`}
                  ></i>
                  <span>{isLogin ? "Sign In" : "Create Account"}</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-gray-600">
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </p>
            <button
              onClick={switchMode}
              className="mt-2 text-blue-600 hover:text-blue-800 font-semibold"
            >
              {isLogin ? "Create Account" : "Sign In"}
            </button>
          </div>

          {isLogin && (
            <div className="mt-6 text-center">
              <button
                onClick={() => {
                  setError(
                    "Forgot password feature will be implemented with your Appwrite configuration."
                  );
                }}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Forgot your password?
              </button>
            </div>
          )}
        </div>

        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginSignupPage;
