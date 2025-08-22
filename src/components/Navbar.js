import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import LogoutButton from "./LogoutButton";

const Navbar = ({ status }) => {
  const { user } = useAuth();
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const toggleMobileMenu = () => {
    setShowMobileMenu(!showMobileMenu);
  };

  return (
    <>
      {/* Navigation Bar */}
      <nav className="bg-white shadow-lg border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Brand */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-whatsapp-primary rounded-full flex items-center justify-center">
                  <i className="fab fa-whatsapp text-white text-xl"></i>
                </div>
                <div className="hidden sm:block">
                  <h1 className="text-xl font-bold text-gray-800">
                    WhatsApp Dashboard
                  </h1>
                  <p className="text-xs text-gray-500">WordPress Integration</p>
                </div>
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-6">
              {/* Connection Status */}
              <div
                className={`px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-2 ${
                  status?.ready
                    ? "bg-green-100 text-green-800"
                    : status?.reconnecting
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full ${
                    status?.ready
                      ? "bg-green-500"
                      : status?.reconnecting
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  } ${!status?.ready ? "pulse-animation" : ""}`}
                ></div>
                <span>
                  {status?.ready
                    ? "Connected"
                    : status?.reconnecting
                    ? "Reconnecting"
                    : "Disconnected"}
                </span>
              </div>

              {/* User Info */}
              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-800">
                    {user?.name || "User"}
                  </p>
                  <p className="text-xs text-gray-500">{user?.phone}</p>
                </div>
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-semibold">
                    {(user?.name || user?.phone || "U").charAt(0).toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Logout Button */}
              <LogoutButton />
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden">
              <button
                onClick={toggleMobileMenu}
                className="text-gray-500 hover:text-gray-700 focus:outline-none focus:text-gray-700 p-2"
              >
                <i
                  className={`fas ${
                    showMobileMenu ? "fa-times" : "fa-bars"
                  } text-xl`}
                ></i>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {showMobileMenu && (
          <div className="md:hidden border-t border-gray-200 bg-white">
            <div className="px-4 py-4 space-y-4">
              {/* Connection Status */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">
                  Status:
                </span>
                <div
                  className={`px-3 py-1 rounded-full text-xs font-medium flex items-center space-x-2 ${
                    status?.ready
                      ? "bg-green-100 text-green-800"
                      : status?.reconnecting
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  <div
                    className={`w-2 h-2 rounded-full ${
                      status?.ready
                        ? "bg-green-500"
                        : status?.reconnecting
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    } ${!status?.ready ? "pulse-animation" : ""}`}
                  ></div>
                  <span>
                    {status?.ready
                      ? "Connected"
                      : status?.reconnecting
                      ? "Reconnecting"
                      : "Disconnected"}
                  </span>
                </div>
              </div>

              {/* User Info */}
              <div className="flex items-center justify-between border-t pt-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                    <span className="text-white font-semibold">
                      {(user?.name || user?.phone || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      {user?.name || "User"}
                    </p>
                    <p className="text-xs text-gray-500">{user?.phone}</p>
                  </div>
                </div>
                <LogoutButton className="text-sm px-3 py-2" />
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  );
};

export default Navbar;
