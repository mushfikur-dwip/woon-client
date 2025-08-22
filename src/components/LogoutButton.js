import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import LoadingSpinner from "./LoadingSpinner";

const LogoutButton = ({ className = "" }) => {
  const { logout, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleLogout = async () => {
    setLoading(true);

    // Add small delay for better UX
    await new Promise((resolve) => setTimeout(resolve, 500));

    logout();
    setLoading(false);
    setShowConfirm(false);
  };

  const handleLogoutClick = () => {
    setShowConfirm(true);
  };

  const handleCancel = () => {
    setShowConfirm(false);
  };

  if (showConfirm) {
    return (
      <div className="relative">
        {/* Confirmation Dropdown */}
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 p-4 z-50">
          <div className="text-center">
            <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <i className="fas fa-sign-out-alt text-xl"></i>
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Sign Out Confirmation
            </h3>
            <p className="text-sm text-gray-600 mb-1">
              Are you sure you want to sign out?
            </p>
            <p className="text-xs text-gray-500 mb-4">
              You'll need to verify your phone again to access the dashboard
            </p>

            <div className="flex space-x-3">
              <button
                onClick={handleCancel}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-gray-200 hover:bg-gray-300 disabled:bg-gray-100 text-gray-700 rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <LoadingSpinner size="small" color="white" />
                ) : (
                  <>
                    <i className="fas fa-sign-out-alt"></i>
                    <span>Sign Out</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Backdrop */}
        <div className="fixed inset-0 z-40" onClick={handleCancel}></div>

        {/* Logout Button (Active State) */}
        <button
          onClick={() => setShowConfirm(false)}
          className={`flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg font-medium transition-all duration-200 hover:bg-red-700 hover:shadow-lg ${className}`}
        >
          <i className="fas fa-sign-out-alt"></i>
          <span className="hidden sm:block">Sign Out</span>
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={handleLogoutClick}
      disabled={loading}
      className={`flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-lg font-medium transition-all duration-200 hover:shadow-lg ${className}`}
      title={user?.name ? `Sign out ${user.name}` : "Sign out"}
    >
      <i className="fas fa-sign-out-alt"></i>
      <span className="hidden sm:block">Sign Out</span>
    </button>
  );
};

export default LogoutButton;
