import { Injectable } from '@angular/core';
import { StorageConfig, AuthTokens, User } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class StorageService {
  private config!: StorageConfig;
  private storage!: Storage;

  initialize(config: StorageConfig): void {
    this.config = config;
    this.storage = this.getStorageProvider();
  }

  private getStorageProvider(): Storage {
    switch (this.config.storageType) {
      case 'localStorage':
        return localStorage;
      case 'sessionStorage':
        return sessionStorage;
      case 'custom':
        if (!this.config.customStorage) {
          throw new Error('Custom storage implementation required but not provided');
        }
        return this.config.customStorage;
      case 'memory':
        return new MemoryStorage();
      default:
        return localStorage;
    }
  }

  private getKey(key: string): string {
    return `${this.config.keyPrefix}${key}`;
  }

  private encrypt(value: string): string {
    if (!this.config.encryptTokens) {
      return value;
    }
    
    // Simple Base64 encoding - in production, use proper encryption
    return btoa(value);
  }

  private decrypt(value: string): string {
    if (!this.config.encryptTokens) {
      return value;
    }
    
    try {
      return atob(value);
    } catch {
      return value; // Return as-is if decryption fails
    }
  }

  storeTokens(tokens: AuthTokens): void {
    try {
      const tokenData = {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        idToken: tokens.idToken,
        tokenType: tokens.tokenType,
        expiresIn: tokens.expiresIn,
        scope: tokens.scope,
        storedAt: Date.now()
      };

      const encryptedData = this.encrypt(JSON.stringify(tokenData));
      this.storage.setItem(this.getKey('tokens'), encryptedData);
    } catch (error) {
      console.error('Failed to store tokens:', error);
      throw new Error('Token storage failed');
    }
  }

  getStoredTokens(): AuthTokens | null {
    try {
      const encryptedData = this.storage.getItem(this.getKey('tokens'));
      if (!encryptedData) {
        return null;
      }

      const decryptedData = this.decrypt(encryptedData);
      const tokenData = JSON.parse(decryptedData);

      // Validate token data structure
      if (!tokenData.accessToken || !tokenData.tokenType) {
        this.clearTokens();
        return null;
      }

      return {
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        idToken: tokenData.idToken,
        tokenType: tokenData.tokenType,
        expiresIn: tokenData.expiresIn,
        scope: tokenData.scope
      };
    } catch (error) {
      console.error('Failed to retrieve tokens:', error);
      this.clearTokens(); // Clear corrupted data
      return null;
    }
  }

  storeUser(user: User): void {
    try {
      const userData = {
        ...user,
        storedAt: Date.now()
      };

      const encryptedData = this.encrypt(JSON.stringify(userData));
      this.storage.setItem(this.getKey('user'), encryptedData);
    } catch (error) {
      console.error('Failed to store user:', error);
      throw new Error('User storage failed');
    }
  }

  getStoredUser(): User | null {
    try {
      const encryptedData = this.storage.getItem(this.getKey('user'));
      if (!encryptedData) {
        return null;
      }

      const decryptedData = this.decrypt(encryptedData);
      const userData = JSON.parse(decryptedData);

      // Remove storage metadata
      delete userData.storedAt;

      return userData;
    } catch (error) {
      console.error('Failed to retrieve user:', error);
      this.clearUser(); // Clear corrupted data
      return null;
    }
  }

  storeSessionData(key: string, value: any): void {
    try {
      const sessionData = {
        value,
        storedAt: Date.now()
      };

      const encryptedData = this.encrypt(JSON.stringify(sessionData));
      this.storage.setItem(this.getKey(`session_${key}`), encryptedData);
    } catch (error) {
      console.error(`Failed to store session data for key ${key}:`, error);
    }
  }

  getSessionData(key: string): any {
    try {
      const encryptedData = this.storage.getItem(this.getKey(`session_${key}`));
      if (!encryptedData) {
        return null;
      }

      const decryptedData = this.decrypt(encryptedData);
      const sessionData = JSON.parse(decryptedData);

      return sessionData.value;
    } catch (error) {
      console.error(`Failed to retrieve session data for key ${key}:`, error);
      return null;
    }
  }

  clearTokens(): void {
    try {
      this.storage.removeItem(this.getKey('tokens'));
    } catch (error) {
      console.error('Failed to clear tokens:', error);
    }
  }

  clearUser(): void {
    try {
      this.storage.removeItem(this.getKey('user'));
    } catch (error) {
      console.error('Failed to clear user:', error);
    }
  }

  clearSessionData(key: string): void {
    try {
      this.storage.removeItem(this.getKey(`session_${key}`));
    } catch (error) {
      console.error(`Failed to clear session data for key ${key}:`, error);
    }
  }

  clearAll(): void {
    try {
      // Get all keys that match our prefix
      const keysToRemove: string[] = [];
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i);
        if (key && key.startsWith(this.config.keyPrefix)) {
          keysToRemove.push(key);
        }
      }

      // Remove all matching keys
      keysToRemove.forEach(key => this.storage.removeItem(key));
    } catch (error) {
      console.error('Failed to clear all storage:', error);
    }
  }

  isTokenExpired(tokens: AuthTokens): boolean {
    if (!tokens.expiresIn) {
      return false; // Cannot determine expiration
    }

    const now = Date.now();
    const tokenData = this.storage.getItem(this.getKey('tokens'));
    
    if (!tokenData) {
      return true;
    }

    try {
      const decryptedData = this.decrypt(tokenData);
      const storedData = JSON.parse(decryptedData);
      const expirationTime = storedData.storedAt + (tokens.expiresIn * 1000);
      
      return now >= expirationTime;
    } catch {
      return true; // Assume expired if we can't parse
    }
  }

  getTokenExpirationTime(): number | null {
    try {
      const tokenData = this.storage.getItem(this.getKey('tokens'));
      if (!tokenData) {
        return null;
      }

      const decryptedData = this.decrypt(tokenData);
      const storedData = JSON.parse(decryptedData);
      
      if (!storedData.expiresIn || !storedData.storedAt) {
        return null;
      }

      return storedData.storedAt + (storedData.expiresIn * 1000);
    } catch {
      return null;
    }
  }
}

class MemoryStorage implements Storage {
  private data: { [key: string]: string } = {};

  get length(): number {
    return Object.keys(this.data).length;
  }

  key(index: number): string | null {
    const keys = Object.keys(this.data);
    return keys[index] || null;
  }

  getItem(key: string): string | null {
    return this.data[key] || null;
  }

  setItem(key: string, value: string): void {
    this.data[key] = value;
  }

  removeItem(key: string): void {
    delete this.data[key];
  }

  clear(): void {
    this.data = {};
  }
}