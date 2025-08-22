const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = localStorage.getItem("apiKey") || null;
  }

  // Set auth token
  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem("apiKey", token);
    } else {
      localStorage.removeItem("apiKey");
    }
  }

  // Get auth token (refresh from localStorage)
  getToken() {
    if (!this.token) {
      this.token = localStorage.getItem("apiKey");
    }
    return this.token;
  }

  // Refresh token from localStorage
  refreshToken() {
    this.token = localStorage.getItem("apiKey");
    return this.token;
  }

  // Make HTTP request
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;

    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    // Add auth header if token exists
    const token = this.getToken();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
      console.log(
        `🔑 Making API request to ${endpoint} with token:`,
        token.substring(0, 10) + "..."
      );
    } else {
      console.log(`⚠️ Making API request to ${endpoint} WITHOUT token`);
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || `HTTP error! status: ${response.status}`
        );
      }

      return data;
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // Authentication APIs
  async register(userData) {
    return this.request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  }

  async verifyEmail(email, otp) {
    return this.request("/api/auth/verify-email", {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });
  }

  async login(email, password) {
    const result = await this.request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (result.success && result.defaultApiKey) {
      this.setToken(result.defaultApiKey);
    }

    return result;
  }

  async addPhoneNumber(phone) {
    return this.request("/api/auth/add-phone", {
      method: "POST",
      body: JSON.stringify({ phone }),
    });
  }

  async verifyPhone(phone, otp) {
    return this.request("/api/auth/verify-phone", {
      method: "POST",
      body: JSON.stringify({ phone, otp }),
    });
  }

  async forgotPassword(email) {
    return this.request("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(email, otp, newPassword) {
    return this.request("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email, otp, newPassword }),
    });
  }

  async getUserProfile() {
    return this.request("/api/auth/profile");
  }

  // WhatsApp APIs
  async getWhatsAppStatus() {
    return this.request("/api/whatsapp/status");
  }

  async initializeWhatsApp() {
    return this.request("/api/whatsapp/initialize", {
      method: "POST",
    });
  }

  async getQRCode() {
    return this.request("/api/whatsapp/qr");
  }

  async restartWhatsApp() {
    return this.request("/api/whatsapp/restart", {
      method: "POST",
    });
  }

  async clearWhatsAppSession() {
    return this.request("/api/whatsapp/clear-session", {
      method: "POST",
    });
  }

  async sendMessage(phoneNumber, message) {
    return this.request("/api/whatsapp/send-message", {
      method: "POST",
      body: JSON.stringify({ phoneNumber, message }),
    });
  }

  async sendBulkMessages(phoneNumbers, message, senderName) {
    return this.request("/api/whatsapp/send-bulk", {
      method: "POST",
      body: JSON.stringify({ phoneNumbers, message, senderName }),
    });
  }

  // API Key Management
  async generateApiKey(name) {
    return this.request("/api/keys/generate", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  }

  async getApiKeys() {
    return this.request("/api/keys");
  }

  async deleteApiKey(keyId) {
    return this.request(`/api/keys/${keyId}`, {
      method: "DELETE",
    });
  }

  // Legacy methods (for backward compatibility)
  async getStatus() {
    try {
      return await this.getWhatsAppStatus();
    } catch (error) {
      // Fallback to old endpoint
      return this.request("/api/status");
    }
  }

  async restartClient() {
    return this.restartWhatsApp();
  }

  async clearSession() {
    return this.clearWhatsAppSession();
  }

  // Test send message (for API key validation)
  async testSendMessage(apiKey, phoneNumber, message) {
    return this.request("/api/send-bulk-whatsapp", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        phoneNumbers: [phoneNumber],
        message: message,
        senderName: "Test",
      }),
    });
  }

  // Get combined authentication info
  async getCombinedAuthInfo() {
    return this.request("/api/keys/combined-auth");
  }

  // Logout
  logout() {
    this.setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("userProfile");
  }
}

export const apiService = new ApiService();
export default apiService;
