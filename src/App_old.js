import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { apiService } from "./services/api";
import LoadingSpinner from "./components/LoadingSpinner";
import Alert from "./components/Alert";
import QRCodeDisplay from "./components/QRCodeDisplay";
import LoginSignupPage from "./components/LoginSignupPage";
import Navbar from "./components/Navbar";

// Dashboard Component (Protected)
const Dashboard = () => {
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
  const [apiKeys, setApiKeys] = useState([]);
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [showNewKeyForm, setShowNewKeyForm] = useState(false);

  // Intervals for status checking
  const [statusInterval, setStatusInterval] = useState(null);
  const [qrCheckInterval, setQrCheckInterval] = useState(null);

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

  // Check server status
  const checkStatus = async () => {
    try {
      const data = await apiService.getStatus();
      setStatus(data);
      if (error) setError(null); // Clear error if status check succeeds
    } catch (err) {
      setError("Failed to connect to WhatsApp server: " + err.message);
    }
  };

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

  // Get API keys
  const getApiKeys = async () => {
    try {
      const data = await apiService.getApiKeys();
      if (data.success) {
        setApiKeys(data.keys);
      }
    } catch (err) {
      console.error("Failed to fetch API keys:", err);
    }
  };

  // Generate new API key
  const generateNewApiKey = async () => {
    if (!newKeyName.trim()) {
      setError("Please enter a name for the API key");
      return;
    }

    try {
      setLoading(true);
      const data = await apiService.generateApiKey(newKeyName.trim());
      if (data.success) {
        setSuccess(`New API key "${newKeyName}" generated successfully!`);
        setNewKeyName("");
        setShowNewKeyForm(false);
        getApiKeys(); // Refresh the list
      } else {
        setError(data.message || "Failed to generate API key");
      }
    } catch (err) {
      setError("Failed to generate API key: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Copy to clipboard
  const copyToClipboard = (text, label = "Text") => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setSuccess(`${label} copied to clipboard!`);
        })
        .catch(() => {
          setError("Failed to copy to clipboard");
        });
    } else {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        setSuccess(`${label} copied to clipboard!`);
      } catch (err) {
        setError("Failed to copy to clipboard");
      }
      document.body.removeChild(textArea);
    }
  };

  // Restart client
  const restartClient = async () => {
    if (
      !window.confirm("Are you sure you want to restart the WhatsApp client?")
    ) {
      return;
    }

    try {
      setLoading(true);
      const data = await apiService.restartClient();
      if (data.success) {
        setSuccess("WhatsApp client is restarting...");
        setStatus((prev) => ({
          ...prev,
          ready: false,
          apiKey: null,
          hasApiKey: false,
        }));
        setQrCode(null);
        setTimeout(checkStatus, 3000);
      } else {
        setError(data.message || "Failed to restart client");
      }
    } catch (err) {
      setError("Failed to restart client: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Clear session
  const clearSession = async () => {
    if (
      !window.confirm(
        "Are you sure you want to clear the session? You will need to scan QR code again."
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      const data = await apiService.clearSession();
      if (data.success) {
        setSuccess("Session cleared successfully!");
        setStatus((prev) => ({
          ...prev,
          ready: false,
          apiKey: null,
          hasApiKey: false,
        }));
        setQrCode(null);
        setApiKeys([]);
        setTimeout(checkStatus, 2000);
      } else {
        setError(data.message || "Failed to clear session");
      }
    } catch (err) {
      setError("Failed to clear session: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Initial setup
  useEffect(() => {
    const initialize = async () => {
      await checkStatus();
      await getApiKeys();
      setLoading(false);

      // Set up periodic status checking
      const interval = setInterval(checkStatus, 5000);
      setStatusInterval(interval);

      // If not ready and no QR, try to get QR code
      setTimeout(() => {
        if (!status.ready && !qrCode) {
          getQRCode();
        }
      }, 2000);
    };

    initialize();

    return () => {
      if (statusInterval) clearInterval(statusInterval);
      if (qrCheckInterval) clearInterval(qrCheckInterval);
    };
  }, []);

  // Monitor for connection after QR scan
  useEffect(() => {
    if (qrCode && !status.ready) {
      const interval = setInterval(() => {
        checkStatus();
        getApiKeys();
      }, 3000);
      setQrCheckInterval(interval);
    } else if (status.ready && qrCheckInterval) {
      clearInterval(qrCheckInterval);
      setQrCheckInterval(null);
      setQrCode(null);
      if (!success) {
        setSuccess("🎉 WhatsApp Connected Successfully! API Key generated.");
      }
    }

    return () => {
      if (qrCheckInterval) {
        clearInterval(qrCheckInterval);
        setQrCheckInterval(null);
      }
    };
  }, [qrCode, status.ready, qrCheckInterval, success]);

  return (
    <div className="min-h-screen gradient-bg">
      {/* Navigation */}
      <Navbar status={status} />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Welcome Message */}
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Welcome to your Dashboard! 👋
          </h2>
          <p className="text-gray-600">
            Connect your WhatsApp account to start sending notifications
          </p>
        </div>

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

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Connection Status Card */}
          <div className="bg-white rounded-2xl card-shadow overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i className="fas fa-wifi mr-3 text-blue-600"></i>
                Connection Status
              </h2>
            </div>
            <div className="p-6">
              <div
                className={`p-4 rounded-xl mb-4 transition-all duration-300 ${
                  status.ready
                    ? "connected-status"
                    : "border-2 border-dashed border-gray-300 bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Current Status</p>
                    <p
                      className={`font-semibold text-lg ${
                        status.ready ? "text-green-600" : "text-gray-600"
                      }`}
                    >
                      {status.message}
                    </p>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full ${
                      status.ready ? "bg-green-500" : "bg-gray-400"
                    } ${!status.ready ? "pulse-animation" : ""}`}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-xl">
                  <p className="text-blue-600 font-bold text-xl">
                    {status.hasApiKey ? "Yes" : "No"}
                  </p>
                  <p className="text-sm text-gray-600">API Key Available</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-xl">
                  <p className="text-purple-600 font-bold text-xl">
                    {apiKeys.length}
                  </p>
                  <p className="text-sm text-gray-600">Total Keys</p>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={getQRCode}
                  disabled={loading || status.ready}
                  className={`w-full py-3 px-4 rounded-xl font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
                    status.ready
                      ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                      : "bg-whatsapp-primary hover:bg-whatsapp-secondary text-white hover:shadow-lg"
                  }`}
                >
                  {loading ? (
                    <LoadingSpinner size="small" color="white" />
                  ) : status.ready ? (
                    <>
                      <i className="fas fa-check-circle"></i>
                      <span>Connected</span>
                    </>
                  ) : (
                    <>
                      <i className="fas fa-qrcode"></i>
                      <span>Get QR Code</span>
                    </>
                  )}
                </button>

                <div className="flex space-x-2">
                  <button
                    onClick={() => setShowApiKeys(!showApiKeys)}
                    className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
                  >
                    <i className="fas fa-key"></i>
                    <span>Manage Keys</span>
                  </button>
                  <button
                    onClick={() => setShowNewKeyForm(!showNewKeyForm)}
                    disabled={!status.ready}
                    className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
                  >
                    <i className="fas fa-plus"></i>
                    <span>New Key</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* QR Code or API Key Display */}
          <div className="bg-white rounded-2xl card-shadow overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-green-50 to-emerald-50 border-b">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i
                  className={`fas ${
                    status.ready ? "fa-key" : "fa-qrcode"
                  } mr-3 text-green-600`}
                ></i>
                {status.ready ? "API Key" : "WhatsApp QR Code"}
              </h2>
            </div>
            <div className="p-6">
              {status.ready && status.apiKey ? (
                <div className="api-key-box rounded-xl p-6 text-center">
                  <div className="mb-6">
                    <i className="fas fa-key text-blue-500 text-4xl mb-4"></i>
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      Your API Key
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Copy this key and paste it in your WordPress admin panel
                    </p>
                  </div>
                  <div className="bg-white border-2 border-blue-200 rounded-xl p-4 mb-6">
                    <code className="text-sm font-mono text-gray-800 break-all select-all">
                      {status.apiKey}
                    </code>
                  </div>
                  <button
                    onClick={() => copyToClipboard(status.apiKey, "API Key")}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-200 flex items-center justify-center space-x-2 mx-auto hover:shadow-lg"
                  >
                    <i className="fas fa-copy"></i>
                    <span>Copy API Key</span>
                  </button>
                </div>
              ) : qrCode ? (
                <div className="text-center">
                  <div className="mb-6">
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      Scan QR Code
                    </h3>
                    <p className="text-sm text-gray-600 mb-6">
                      Open WhatsApp → Settings → Linked Devices → Link a Device
                    </p>
                  </div>
                  <QRCodeDisplay value={qrCode} size={256} className="mb-6" />
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <p className="text-yellow-800 text-sm flex items-center justify-center space-x-2">
                      <i className="fas fa-info-circle"></i>
                      <span>
                        After scanning, your API key will be generated
                        automatically
                      </span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <LoadingSpinner
                    size="large"
                    color="blue"
                    className="mx-auto mb-6"
                  />
                  <p className="text-gray-600">
                    {status.reconnecting
                      ? "Reconnecting to WhatsApp..."
                      : "Initializing WhatsApp client..."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Rest of the dashboard content remains the same... */}
        {/* (New API Key Form, API Keys Management, Advanced Controls, Instructions) */}
        {/* I'm keeping this part short for brevity, but all the existing functionality remains */}

        {/* New API Key Form */}
        {showNewKeyForm && (
          <div className="mt-8 bg-white rounded-2xl card-shadow overflow-hidden fade-in">
            <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-purple-50 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i className="fas fa-plus-circle mr-3 text-indigo-600"></i>
                Generate New API Key
              </h2>
              <button
                onClick={() => setShowNewKeyForm(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6">
              <div className="max-w-md mx-auto">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API Key Name
                </label>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g., WordPress Plugin, Mobile App"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <div className="flex space-x-3 mt-4">
                  <button
                    onClick={generateNewApiKey}
                    disabled={loading || !newKeyName.trim()}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl font-medium transition-colors"
                  >
                    {loading ? (
                      <LoadingSpinner size="small" color="white" />
                    ) : (
                      "Generate Key"
                    )}
                  </button>
                  <button
                    onClick={() => setShowNewKeyForm(false)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-3 rounded-xl font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* API Keys Management */}
        {showApiKeys && (
          <div className="mt-8 bg-white rounded-2xl card-shadow overflow-hidden fade-in">
            <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-slate-50 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i className="fas fa-cogs mr-3 text-gray-600"></i>
                API Keys Management
              </h2>
              <button
                onClick={() => setShowApiKeys(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6">
              {apiKeys.length > 0 ? (
                <div className="space-y-4">
                  {apiKeys.map((key, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <p className="font-medium text-gray-800">
                            {key.name}
                          </p>
                          {key.isDefault && (
                            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 font-mono">
                          Key: {key.fullKey}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Created: {new Date(key.created).toLocaleString()} |
                          Requests: {key.requestCount}
                          {key.lastUsed &&
                            ` | Last Used: ${new Date(
                              key.lastUsed
                            ).toLocaleString()}`}
                        </p>
                      </div>
                      <button
                        onClick={() => copyToClipboard(key.fullKey, "API Key")}
                        className="ml-4 text-blue-600 hover:text-blue-800 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        <i className="fas fa-copy text-lg"></i>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <i className="fas fa-key text-6xl mb-6 text-gray-300"></i>
                  <h3 className="text-lg font-medium mb-2">
                    No API Keys Found
                  </h3>
                  <p>Connect WhatsApp to generate your first API key.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Advanced Controls */}
        <div className="mt-8 bg-white rounded-2xl card-shadow overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-orange-50 to-red-50 border-b">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center">
              <i className="fas fa-tools mr-3 text-orange-600"></i>
              Advanced Controls
            </h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button
                onClick={restartClient}
                disabled={loading}
                className="flex items-center justify-center px-6 py-4 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all duration-200 space-x-3"
              >
                <i className="fas fa-redo text-lg"></i>
                <span>Restart WhatsApp Client</span>
              </button>
              <button
                onClick={clearSession}
                disabled={loading}
                className="flex items-center justify-center px-6 py-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all duration-200 space-x-3"
              >
                <i className="fas fa-trash text-lg"></i>
                <span>Clear Session</span>
              </button>
            </div>
            <Alert
              type="warning"
              message="⚠️ Warning: Use these controls only if you're experiencing connection issues. Clearing session will require you to scan QR code again."
              className="mb-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
const AppContent = () => {
  const { isAuthenticated, loading, login } = useAuth();

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-whatsapp-primary rounded-full flex items-center justify-center mx-auto mb-6">
            <i className="fab fa-whatsapp text-white text-3xl"></i>
          </div>
          <LoadingSpinner size="large" color="blue" className="mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <LoginSignupPage onLogin={login} />;
  }

  // Show dashboard if authenticated
  return <Dashboard />;
};

// Root App with AuthProvider
const App = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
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
  const [apiKeys, setApiKeys] = useState([]);
  const [showApiKeys, setShowApiKeys] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [showNewKeyForm, setShowNewKeyForm] = useState(false);

  // Intervals for status checking
  const [statusInterval, setStatusInterval] = useState(null);
  const [qrCheckInterval, setQrCheckInterval] = useState(null);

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

  // Check server status
  const checkStatus = async () => {
    try {
      const data = await apiService.getStatus();
      setStatus(data);
      if (error) setError(null); // Clear error if status check succeeds
    } catch (err) {
      setError("Failed to connect to WhatsApp server: " + err.message);
    }
  };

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

  // Get API keys
  const getApiKeys = async () => {
    try {
      const data = await apiService.getApiKeys();
      if (data.success) {
        setApiKeys(data.keys);
      }
    } catch (err) {
      console.error("Failed to fetch API keys:", err);
    }
  };

  // Generate new API key
  const generateNewApiKey = async () => {
    if (!newKeyName.trim()) {
      setError("Please enter a name for the API key");
      return;
    }

    try {
      setLoading(true);
      const data = await apiService.generateApiKey(newKeyName.trim());
      if (data.success) {
        setSuccess(`New API key "${newKeyName}" generated successfully!`);
        setNewKeyName("");
        setShowNewKeyForm(false);
        getApiKeys(); // Refresh the list
      } else {
        setError(data.message || "Failed to generate API key");
      }
    } catch (err) {
      setError("Failed to generate API key: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Copy to clipboard
  const copyToClipboard = (text, label = "Text") => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setSuccess(`${label} copied to clipboard!`);
        })
        .catch(() => {
          setError("Failed to copy to clipboard");
        });
    } else {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand("copy");
        setSuccess(`${label} copied to clipboard!`);
      } catch (err) {
        setError("Failed to copy to clipboard");
      }
      document.body.removeChild(textArea);
    }
  };

  // Restart client
  const restartClient = async () => {
    if (
      !window.confirm("Are you sure you want to restart the WhatsApp client?")
    ) {
      return;
    }

    try {
      setLoading(true);
      const data = await apiService.restartClient();
      if (data.success) {
        setSuccess("WhatsApp client is restarting...");
        setStatus((prev) => ({
          ...prev,
          ready: false,
          apiKey: null,
          hasApiKey: false,
        }));
        setQrCode(null);
        setTimeout(checkStatus, 3000);
      } else {
        setError(data.message || "Failed to restart client");
      }
    } catch (err) {
      setError("Failed to restart client: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Clear session
  const clearSession = async () => {
    if (
      !window.confirm(
        "Are you sure you want to clear the session? You will need to scan QR code again."
      )
    ) {
      return;
    }

    try {
      setLoading(true);
      const data = await apiService.clearSession();
      if (data.success) {
        setSuccess("Session cleared successfully!");
        setStatus((prev) => ({
          ...prev,
          ready: false,
          apiKey: null,
          hasApiKey: false,
        }));
        setQrCode(null);
        setApiKeys([]);
        setTimeout(checkStatus, 2000);
      } else {
        setError(data.message || "Failed to clear session");
      }
    } catch (err) {
      setError("Failed to clear session: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Initial setup
  useEffect(() => {
    const initialize = async () => {
      await checkStatus();
      await getApiKeys();
      setLoading(false);

      // Set up periodic status checking
      const interval = setInterval(checkStatus, 5000);
      setStatusInterval(interval);

      // If not ready and no QR, try to get QR code
      setTimeout(() => {
        if (!status.ready && !qrCode) {
          getQRCode();
        }
      }, 2000);
    };

    initialize();

    return () => {
      if (statusInterval) clearInterval(statusInterval);
      if (qrCheckInterval) clearInterval(qrCheckInterval);
    };
  }, []);

  // Monitor for connection after QR scan
  useEffect(() => {
    if (qrCode && !status.ready) {
      const interval = setInterval(() => {
        checkStatus();
        getApiKeys();
      }, 3000);
      setQrCheckInterval(interval);
    } else if (status.ready && qrCheckInterval) {
      clearInterval(qrCheckInterval);
      setQrCheckInterval(null);
      setQrCode(null);
      if (!success) {
        setSuccess("🎉 WhatsApp Connected Successfully! API Key generated.");
      }
    }

    return () => {
      if (qrCheckInterval) {
        clearInterval(qrCheckInterval);
        setQrCheckInterval(null);
      }
    };
  }, [qrCode, status.ready, qrCheckInterval, success]);

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <div className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <i className="fab fa-whatsapp text-whatsapp-primary text-4xl"></i>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">
                  WhatsApp Client Dashboard
                </h1>
                <p className="text-sm text-gray-600">
                  WordPress Integration Portal
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div
                className={`px-4 py-2 rounded-full text-sm font-medium flex items-center space-x-2 ${
                  status.ready
                    ? "bg-green-100 text-green-800"
                    : status.reconnecting
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    status.ready
                      ? "bg-green-500"
                      : status.reconnecting
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  } ${!status.ready ? "pulse-animation" : ""}`}
                ></div>
                <span>
                  {status.ready
                    ? "Connected"
                    : status.reconnecting
                    ? "Reconnecting"
                    : "Disconnected"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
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

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {/* Connection Status Card */}
          <div className="bg-white rounded-2xl card-shadow overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-b">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i className="fas fa-wifi mr-3 text-blue-600"></i>
                Connection Status
              </h2>
            </div>
            <div className="p-6">
              <div
                className={`p-4 rounded-xl mb-4 transition-all duration-300 ${
                  status.ready
                    ? "connected-status"
                    : "border-2 border-dashed border-gray-300 bg-gray-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Current Status</p>
                    <p
                      className={`font-semibold text-lg ${
                        status.ready ? "text-green-600" : "text-gray-600"
                      }`}
                    >
                      {status.message}
                    </p>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full ${
                      status.ready ? "bg-green-500" : "bg-gray-400"
                    } ${!status.ready ? "pulse-animation" : ""}`}
                  ></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center p-4 bg-blue-50 rounded-xl">
                  <p className="text-blue-600 font-bold text-xl">
                    {status.hasApiKey ? "Yes" : "No"}
                  </p>
                  <p className="text-sm text-gray-600">API Key Available</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-xl">
                  <p className="text-purple-600 font-bold text-xl">
                    {apiKeys.length}
                  </p>
                  <p className="text-sm text-gray-600">Total Keys</p>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={getQRCode}
                  disabled={loading || status.ready}
                  className={`w-full py-3 px-4 rounded-xl font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
                    status.ready
                      ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                      : "bg-whatsapp-primary hover:bg-whatsapp-secondary text-white hover:shadow-lg"
                  }`}
                >
                  {loading ? (
                    <LoadingSpinner size="small" color="white" />
                  ) : status.ready ? (
                    <>
                      <i className="fas fa-check-circle"></i>
                      <span>Connected</span>
                    </>
                  ) : (
                    <>
                      <i className="fas fa-qrcode"></i>
                      <span>Get QR Code</span>
                    </>
                  )}
                </button>

                <div className="flex space-x-2">
                  <button
                    onClick={() => setShowApiKeys(!showApiKeys)}
                    className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
                  >
                    <i className="fas fa-key"></i>
                    <span>Manage Keys</span>
                  </button>
                  <button
                    onClick={() => setShowNewKeyForm(!showNewKeyForm)}
                    disabled={!status.ready}
                    className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-colors flex items-center justify-center space-x-2"
                  >
                    <i className="fas fa-plus"></i>
                    <span>New Key</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* QR Code or API Key Display */}
          <div className="bg-white rounded-2xl card-shadow overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-green-50 to-emerald-50 border-b">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i
                  className={`fas ${
                    status.ready ? "fa-key" : "fa-qrcode"
                  } mr-3 text-green-600`}
                ></i>
                {status.ready ? "API Key" : "WhatsApp QR Code"}
              </h2>
            </div>
            <div className="p-6">
              {status.ready && status.apiKey ? (
                <div className="api-key-box rounded-xl p-6 text-center">
                  <div className="mb-6">
                    <i className="fas fa-key text-blue-500 text-4xl mb-4"></i>
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      Your API Key
                    </h3>
                    <p className="text-sm text-gray-600 mb-4">
                      Copy this key and paste it in your WordPress admin panel
                    </p>
                  </div>
                  <div className="bg-white border-2 border-blue-200 rounded-xl p-4 mb-6">
                    <code className="text-sm font-mono text-gray-800 break-all select-all">
                      {status.apiKey}
                    </code>
                  </div>
                  <button
                    onClick={() => copyToClipboard(status.apiKey, "API Key")}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-200 flex items-center justify-center space-x-2 mx-auto hover:shadow-lg"
                  >
                    <i className="fas fa-copy"></i>
                    <span>Copy API Key</span>
                  </button>
                </div>
              ) : qrCode ? (
                <div className="text-center">
                  <div className="mb-6">
                    <h3 className="text-xl font-semibold text-gray-800 mb-2">
                      Scan QR Code
                    </h3>
                    <p className="text-sm text-gray-600 mb-6">
                      Open WhatsApp → Settings → Linked Devices → Link a Device
                    </p>
                  </div>
                  <QRCodeDisplay value={qrCode} size={256} className="mb-6" />
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <p className="text-yellow-800 text-sm flex items-center justify-center space-x-2">
                      <i className="fas fa-info-circle"></i>
                      <span>
                        After scanning, your API key will be generated
                        automatically
                      </span>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <LoadingSpinner
                    size="large"
                    color="blue"
                    className="mx-auto mb-6"
                  />
                  <p className="text-gray-600">
                    {status.reconnecting
                      ? "Reconnecting to WhatsApp..."
                      : "Initializing WhatsApp client..."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* New API Key Form */}
        {showNewKeyForm && (
          <div className="mt-8 bg-white rounded-2xl card-shadow overflow-hidden fade-in">
            <div className="px-6 py-4 bg-gradient-to-r from-indigo-50 to-purple-50 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i className="fas fa-plus-circle mr-3 text-indigo-600"></i>
                Generate New API Key
              </h2>
              <button
                onClick={() => setShowNewKeyForm(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6">
              <div className="max-w-md mx-auto">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  API Key Name
                </label>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g., WordPress Plugin, Mobile App"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <div className="flex space-x-3 mt-4">
                  <button
                    onClick={generateNewApiKey}
                    disabled={loading || !newKeyName.trim()}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl font-medium transition-colors"
                  >
                    {loading ? (
                      <LoadingSpinner size="small" color="white" />
                    ) : (
                      "Generate Key"
                    )}
                  </button>
                  <button
                    onClick={() => setShowNewKeyForm(false)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-3 rounded-xl font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* API Keys Management */}
        {showApiKeys && (
          <div className="mt-8 bg-white rounded-2xl card-shadow overflow-hidden fade-in">
            <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-slate-50 border-b flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                <i className="fas fa-cogs mr-3 text-gray-600"></i>
                API Keys Management
              </h2>
              <button
                onClick={() => setShowApiKeys(false)}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="p-6">
              {apiKeys.length > 0 ? (
                <div className="space-y-4">
                  {apiKeys.map((key, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <p className="font-medium text-gray-800">
                            {key.name}
                          </p>
                          {key.isDefault && (
                            <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 font-mono">
                          Key: {key.fullKey}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Created: {new Date(key.created).toLocaleString()} |
                          Requests: {key.requestCount}
                          {key.lastUsed &&
                            ` | Last Used: ${new Date(
                              key.lastUsed
                            ).toLocaleString()}`}
                        </p>
                      </div>
                      <button
                        onClick={() => copyToClipboard(key.fullKey, "API Key")}
                        className="ml-4 text-blue-600 hover:text-blue-800 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        <i className="fas fa-copy text-lg"></i>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <i className="fas fa-key text-6xl mb-6 text-gray-300"></i>
                  <h3 className="text-lg font-medium mb-2">
                    No API Keys Found
                  </h3>
                  <p>Connect WhatsApp to generate your first API key.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Advanced Controls */}
        <div className="mt-8 bg-white rounded-2xl card-shadow overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-orange-50 to-red-50 border-b">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center">
              <i className="fas fa-tools mr-3 text-orange-600"></i>
              Advanced Controls
            </h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <button
                onClick={restartClient}
                disabled={loading}
                className="flex items-center justify-center px-6 py-4 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all duration-200 space-x-3"
              >
                <i className="fas fa-redo text-lg"></i>
                <span>Restart WhatsApp Client</span>
              </button>
              <button
                onClick={clearSession}
                disabled={loading}
                className="flex items-center justify-center px-6 py-4 bg-red-600 hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all duration-200 space-x-3"
              >
                <i className="fas fa-trash text-lg"></i>
                <span>Clear Session</span>
              </button>
            </div>
            <Alert
              type="warning"
              message="⚠️ Warning: Use these controls only if you're experiencing connection issues. Clearing session will require you to scan QR code again."
              className="mb-0"
            />
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-white rounded-2xl card-shadow overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-r from-blue-50 to-cyan-50 border-b">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center">
              <i className="fas fa-book mr-3 text-blue-600"></i>
              How to Use
            </h2>
          </div>
          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="font-bold text-xl">1</span>
                </div>
                <h3 className="font-semibold text-lg mb-3">Scan QR Code</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Click "Get QR Code" and scan it with your WhatsApp mobile app
                  to establish connection
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="font-bold text-xl">2</span>
                </div>
                <h3 className="font-semibold text-lg mb-3">Copy API Key</h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  After successful connection, copy the generated API key for
                  authentication
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="font-bold text-xl">3</span>
                </div>
                <h3 className="font-semibold text-lg mb-3">
                  Configure WordPress
                </h3>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Paste the API key in your WordPress admin panel to enable
                  notifications
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
