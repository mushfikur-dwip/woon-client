import { Client, Account, Databases } from "appwrite";

// Appwrite configuration
const APPWRITE_ENDPOINT =
  process.env.REACT_APP_APPWRITE_ENDPOINT || "https://cloud.appwrite.io/v1";
const APPWRITE_PROJECT_ID = process.env.REACT_APP_APPWRITE_PROJECT_ID;

class AppwriteClient {
  constructor() {
    this.client = new Client()
      .setEndpoint(APPWRITE_ENDPOINT)
      .setProject(APPWRITE_PROJECT_ID);

    this.account = new Account(this.client);
    this.databases = new Databases(this.client);
  }

  // Get current session
  async getCurrentSession() {
    try {
      return await this.account.getSession("current");
    } catch (error) {
      return null;
    }
  }

  // Get current user
  async getCurrentUser() {
    try {
      return await this.account.get();
    } catch (error) {
      return null;
    }
  }

  // Create email session
  async createEmailSession(email, password) {
    try {
      return await this.account.createEmailSession(email, password);
    } catch (error) {
      throw error;
    }
  }

  // Create user account (we'll use our custom API instead)
  async createAccount(userId, email, password, name) {
    try {
      return await this.account.create(userId, email, password, name);
    } catch (error) {
      throw error;
    }
  }

  // Logout
  async logout() {
    try {
      return await this.account.deleteSession("current");
    } catch (error) {
      throw error;
    }
  }

  // Create email verification
  async createEmailVerification(url) {
    try {
      return await this.account.createVerification(url);
    } catch (error) {
      throw error;
    }
  }

  // Confirm email verification
  async confirmEmailVerification(userId, secret) {
    try {
      return await this.account.updateVerification(userId, secret);
    } catch (error) {
      throw error;
    }
  }

  // Create password recovery
  async createPasswordRecovery(email, url) {
    try {
      return await this.account.createRecovery(email, url);
    } catch (error) {
      throw error;
    }
  }

  // Confirm password recovery
  async confirmPasswordRecovery(userId, secret, password, passwordAgain) {
    try {
      return await this.account.updateRecovery(
        userId,
        secret,
        password,
        passwordAgain
      );
    } catch (error) {
      throw error;
    }
  }

  // Create phone verification
  async createPhoneVerification() {
    try {
      return await this.account.createPhoneVerification();
    } catch (error) {
      throw error;
    }
  }

  // Confirm phone verification
  async confirmPhoneVerification(userId, secret) {
    try {
      return await this.account.updatePhoneVerification(userId, secret);
    } catch (error) {
      throw error;
    }
  }
}

// Create a singleton instance
const appwriteClient = new AppwriteClient();

export default appwriteClient;
