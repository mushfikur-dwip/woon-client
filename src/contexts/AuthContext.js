import React, { createContext, useContext, useState, useEffect } from "react";
import { apiService } from "../services/api";

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if user is already logged in on app load
  useEffect(() => {
    const checkAuthStatus = () => {
      try {
        const savedUser = localStorage.getItem("whatsapp_user");
        const loginTime = localStorage.getItem("whatsapp_login_time");

        if (savedUser && loginTime) {
          const user = JSON.parse(savedUser);
          const loginTimestamp = parseInt(loginTime);
          const currentTime = Date.now();

          // Check if session is still valid (24 hours)
          const sessionDuration = 24 * 60 * 60 * 1000; // 24 hours
          if (currentTime - loginTimestamp < sessionDuration) {
            setUser(user);
            setIsAuthenticated(true);

            // Refresh API service token
            const apiKey = localStorage.getItem("apiKey");
            if (apiKey) {
              apiService.setToken(apiKey);
            }
          } else {
            // Session expired, clear data
            logout();
          }
        }
      } catch (error) {
        console.error("Error checking auth status:", error);
        logout();
      } finally {
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  // Login function
  const login = (userData, apiKey = null) => {
    try {
      const user = {
        email: userData.email,
        name: userData.name || userData.email,
        phone: userData.phone,
        loginTime: Date.now(),
        isVerified: userData.isVerified || true,
      };

      setUser(user);
      setIsAuthenticated(true);
      setError(null);

      // Save to localStorage
      localStorage.setItem("whatsapp_user", JSON.stringify(user));
      localStorage.setItem("whatsapp_login_time", user.loginTime.toString());

      // Set API key if provided
      if (apiKey) {
        localStorage.setItem("apiKey", apiKey);
        // Update API service token
        apiService.setToken(apiKey);
      }

      return true;
    } catch (error) {
      console.error("Login error:", error);
      setError("Failed to login. Please try again.");
      return false;
    }
  };

  // Logout function
  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    setError(null);

    // Clear localStorage
    localStorage.removeItem("whatsapp_user");
    localStorage.removeItem("whatsapp_login_time");
    localStorage.removeItem("apiKey");

    // Clear API service token
    apiService.setToken(null);
  };

  // Update user profile
  const updateUser = (updates) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      localStorage.setItem("whatsapp_user", JSON.stringify(updatedUser));
    }
  };

  // Clear error
  const clearError = () => {
    setError(null);
  };

  const value = {
    user,
    isAuthenticated,
    loading,
    error,
    login,
    logout,
    updateUser,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
