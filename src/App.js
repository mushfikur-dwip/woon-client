import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { apiService } from "./services/api";
import LoadingSpinner from "./components/LoadingSpinner";
import Alert from "./components/Alert";
import QRCodeDisplay from "./components/QRCodeDisplay";
import LoginSignupPage from "./components/LoginSignupPage";
import Navbar from "./components/Navbar";
import ApiKeyDisplay from "./components/ApiKeyDisplay";

// Dashboard Component (Protected)
const Dashboard = () => {
  const { user, userApiKey } = useAuth();

  // State management
  const [status, setStatus] = useState({
    ready: false,
    message: "Initializing...",
    apiKey: null,
    hasApiKey: false,
    reconnecting: false,
    hasQR: false,
  });

  const [qrCode, setQrCode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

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

  // Check server status on component mount
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const data = await apiService.getStatus();
        setStatus(data);
        setLoading(false);
      } catch (err) {
        setError("Failed to connect to WhatsApp server: " + err.message);
        setLoading(false);
      }
    };

    checkStatus();

    // Set up status checking interval
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  // Get QR code
  const getQRCode = async () => {
    try {
      setLoading(true);
      const data = await apiService.getQRCode();

      if (data.success && data.qr) {
        setQrCode(data.qr);
        setError(null);
        setSuccess("QR code generated! Scan with WhatsApp mobile app.");
      } else if (data.connected && data.apiKey) {
        setSuccess("Already connected to WhatsApp!");
        setStatus((prev) => ({
          ...prev,
          ready: true,
          apiKey: data.apiKey,
          hasApiKey: true,
        }));
      } else {
        setError(data.message || "Failed to generate QR code");
      }
    } catch (err) {
      setError("Failed to get QR code: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading dashboard..." />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        {/* Alerts */}
        {error && <Alert type="error" message={error} />}
        {success && <Alert type="success" message={success} />}

        {/* Welcome Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            WhatsApp Dashboard
          </h1>
          <p className="text-gray-600">
            Welcome back! Manage your WhatsApp automation.
          </p>
        </div>

        {/* API Keys Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">API Keys</h2>
          <ApiKeyDisplay />
        </div>

        {/* WhatsApp Connection Status */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold text-gray-900">
              WhatsApp Connection
            </h2>
            <div
              className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                status.ready
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full mr-2 ${
                  status.ready ? "bg-green-400" : "bg-red-400"
                }`}
              ></div>
              {status.ready ? "Connected" : "Disconnected"}
            </div>
          </div>

          <p className="text-gray-600 mb-4">{status.message}</p>

          {!status.ready && (
            <button
              onClick={getQRCode}
              disabled={loading}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? "Generating..." : "Connect WhatsApp"}
            </button>
          )}

          {/* QR Code Display */}
          {qrCode && (
            <div className="mt-6">
              <QRCodeDisplay value={qrCode} />
            </div>
          )}
        </div>

        {/* Usage Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Messages Sent
            </h3>
            <p className="text-3xl font-bold text-blue-600">0</p>
            <p className="text-sm text-gray-500">This month</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Active Sessions
            </h3>
            <p className="text-3xl font-bold text-green-600">
              {status.ready ? "1" : "0"}
            </p>
            <p className="text-sm text-gray-500">Currently online</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              API Calls
            </h3>
            <p className="text-3xl font-bold text-purple-600">0</p>
            <p className="text-sm text-gray-500">Today</p>
          </div>
        </div>
      </main>
    </div>
  );
};

// Main App Component
function App() {
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  return (
    <AuthProvider>
      <div className="App">
        <AppContent
          isAuthChecking={isAuthChecking}
          setIsAuthChecking={setIsAuthChecking}
        />
      </div>
    </AuthProvider>
  );
}

// App Content Component
const AppContent = ({ isAuthChecking, setIsAuthChecking }) => {
  const { user, login, logout, loading } = useAuth();

  useEffect(() => {
    // Set auth checking to false after auth context loads
    if (!loading) {
      setIsAuthChecking(false);
    }
  }, [loading, setIsAuthChecking]);

  // Handle login success
  const handleLogin = async (userData, apiKey) => {
    try {
      await login(userData, apiKey);
    } catch (error) {
      console.error("Login handling error:", error);
    }
  };

  if (isAuthChecking || loading) {
    return <LoadingSpinner message="Loading..." />;
  }

  return user ? <Dashboard /> : <LoginSignupPage onLogin={handleLogin} />;
};

export default App;
