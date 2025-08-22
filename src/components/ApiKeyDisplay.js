import React, { useState, useEffect } from "react";

const ApiKeyDisplay = ({ apiKey: propApiKey }) => {
  const [copied, setCopied] = useState(false);
  const [apiKey, setApiKey] = useState(propApiKey);

  // Get API key from localStorage or props
  useEffect(() => {
    if (!propApiKey) {
      const storedKey = localStorage.getItem("apiKey");
      setApiKey(storedKey);
    } else {
      setApiKey(propApiKey);
    }
  }, [propApiKey]);

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!apiKey) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <p className="text-yellow-800 text-sm">
          <i className="fas fa-exclamation-triangle mr-2"></i>
          No API key found. Please login again.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border-2 border-blue-200 p-6">
      <div className="text-center mb-4">
        <i className="fas fa-key text-blue-500 text-3xl mb-3"></i>
        <h3 className="text-lg font-semibold text-gray-800 mb-2">
          Your User API Key
        </h3>
        <p className="text-sm text-gray-600">
          Copy this key for WordPress plugin or API integrations
        </p>
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
        <code className="text-sm font-mono text-gray-800 break-all select-all">
          {apiKey}
        </code>
      </div>

      <button
        onClick={() => copyToClipboard(apiKey)}
        className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 flex items-center justify-center space-x-2 ${
          copied
            ? "bg-green-600 text-white"
            : "bg-blue-600 hover:bg-blue-700 text-white hover:shadow-lg"
        }`}
      >
        <i className={`fas ${copied ? "fa-check" : "fa-copy"}`}></i>
        <span>{copied ? "Copied!" : "Copy User API Key"}</span>
      </button>

      {apiKey?.startsWith("won_user_") && (
        <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3">
          <p className="text-green-800 text-sm">
            <i className="fas fa-info-circle mr-2"></i>
            <strong>New System:</strong> This is your User API Key. After
            connecting WhatsApp, you'll get an Instance Key to use together.
          </p>
        </div>
      )}

      {apiKey?.startsWith("won_") && !apiKey?.startsWith("won_user_") && (
        <div className="mt-4 bg-orange-50 border border-orange-200 rounded-lg p-3">
          <p className="text-orange-800 text-sm">
            <i className="fas fa-exclamation-triangle mr-2"></i>
            <strong>Legacy Key:</strong> This is an old format API key. Please
            register again to get the new dual-key system.
          </p>
        </div>
      )}
    </div>
  );
};

export default ApiKeyDisplay;
