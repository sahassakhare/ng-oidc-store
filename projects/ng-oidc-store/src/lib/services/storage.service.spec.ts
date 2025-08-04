import { TestBed } from '@angular/core/testing';
import { StorageService } from './storage.service';
import { StorageConfig, AuthTokens } from '../models/auth.models';

describe('StorageService', () => {
  let service: StorageService;
  let mockStorage: Storage;

  beforeEach(() => {
    // Create a mock storage
    mockStorage = {
      length: 0,
      data: {} as { [key: string]: string },
      key: function(index: number): string | null {
        const keys = Object.keys(this.data);
        return keys[index] || null;
      },
      getItem: function(key: string): string | null {
        return this.data[key] || null;
      },
      setItem: function(key: string, value: string): void {
        this.data[key] = value;
        this.length = Object.keys(this.data).length;
      },
      removeItem: function(key: string): void {
        delete this.data[key];
        this.length = Object.keys(this.data).length;
      },
      clear: function(): void {
        this.data = {};
        this.length = 0;
      }
    } as Storage;

    TestBed.configureTestingModule({
      providers: [StorageService]
    });
    
    service = TestBed.inject(StorageService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initialize', () => {
    it('should initialize with localStorage config', () => {
      const config: StorageConfig = {
        storageType: 'localStorage',
        keyPrefix: 'test_',
        encryptTokens: false
      };

      expect(() => service.initialize(config)).not.toThrow();
    });

    it('should initialize with custom storage config', () => {
      const config: StorageConfig = {
        storageType: 'custom',
        keyPrefix: 'test_',
        encryptTokens: false,
        customStorage: mockStorage
      };

      expect(() => service.initialize(config)).not.toThrow();
    });

    it('should throw error when custom storage not provided', () => {
      const config: StorageConfig = {
        storageType: 'custom',
        keyPrefix: 'test_',
        encryptTokens: false
      };

      expect(() => service.initialize(config)).toThrow('Custom storage implementation required but not provided');
    });
  });

  describe('token storage', () => {
    beforeEach(() => {
      const config: StorageConfig = {
        storageType: 'custom',
        keyPrefix: 'test_',
        encryptTokens: false,
        customStorage: mockStorage
      };
      service.initialize(config);
    });

    it('should store and retrieve tokens', () => {
      const tokens: AuthTokens = {
        accessToken: 'test-access-token',
        refreshToken: 'test-refresh-token',
        idToken: 'test-id-token',
        tokenType: 'Bearer',
        expiresIn: 3600
      };

      service.storeTokens(tokens);
      const retrieved = service.getStoredTokens();

      expect(retrieved).toBeTruthy();
      expect(retrieved?.accessToken).toBe(tokens.accessToken);
      expect(retrieved?.refreshToken).toBe(tokens.refreshToken);
      expect(retrieved?.idToken).toBe(tokens.idToken);
    });

    it('should clear tokens', () => {
      const tokens: AuthTokens = {
        accessToken: 'test-access-token',
        tokenType: 'Bearer',
        expiresIn: 3600
      };

      service.storeTokens(tokens);
      service.clearTokens();
      const retrieved = service.getStoredTokens();

      expect(retrieved).toBeNull();
    });
  });

  describe('encryption', () => {
    it('should encrypt tokens when encryptTokens is true', () => {
      const config: StorageConfig = {
        storageType: 'custom',
        keyPrefix: 'test_',
        encryptTokens: true,
        customStorage: mockStorage
      };
      service.initialize(config);

      const tokens: AuthTokens = {
        accessToken: 'test-access-token',
        tokenType: 'Bearer',
        expiresIn: 3600
      };

      service.storeTokens(tokens);
      
      // Check that the stored value is base64 encoded
      const storedValue = mockStorage.getItem('test_tokens');
      expect(storedValue).toBeTruthy();
      expect(() => JSON.parse(storedValue!)).toThrow(); // Should not be plain JSON
      
      // But retrieving should decrypt properly
      const retrieved = service.getStoredTokens();
      expect(retrieved?.accessToken).toBe(tokens.accessToken);
    });
  });
});