export interface User {
  sub: string;
  name?: string;
  email?: string;
  preferred_username?: string;
  given_name?: string;
  family_name?: string;
  [key: string]: any;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  tokenType: string;
  expiresIn: number;
  scope?: string;
}

export interface TokenMetadata {
  tokenExpiration: number | null;
  refreshTokenExpiration: number | null;
  issuedAt: number;
  lastRefreshed: number | null;
}

export interface PendingRequest {
  id: string;
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: any;
  timestamp: number;
  resolve: (value: any) => void;
  reject: (error: any) => void;
}

export interface AuthError {
  type: 'login' | 'logout' | 'refresh' | 'silent_renewal' | 'storage' | 'network';
  message: string;
  details?: any;
  timestamp: number;
  code?: string;
}

export interface RenewalError extends AuthError {
  type: 'silent_renewal';
  retryCount: number;
  maxRetries: number;
  nextRetryAt: number | null;
}

export interface SilentRenewalConfig {
  useIframe: boolean;
  iframeTimeoutMs: number;
  usePopupFallback: boolean;
  popupTimeoutMs: number;
  maxRetries: number;
  retryDelayMs: number;
  renewalBuffer: number;
}

export interface StorageConfig {
  storageType: 'localStorage' | 'sessionStorage' | 'memory' | 'custom';
  keyPrefix: string;
  encryptTokens: boolean;
  customStorage?: Storage;
}

export interface NgOidcStoreConfig {
  clientId: string;
  authority: string;
  redirectUri: string;
  scope: string;
  responseType: string;
  silentRenewal: SilentRenewalConfig;
  storage: StorageConfig;
  automaticSilentRenew: boolean;
  refreshTokenEnabled: boolean;
  refreshTokenRotation: boolean;
  loadUserInfo: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error' | 'none';
}

export interface AuthStatus {
  isAuthenticated: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  silentRenewalInProgress: boolean;
  isTokenExpired: boolean;
  isIdle: boolean;
}