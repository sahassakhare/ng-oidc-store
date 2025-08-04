import { User, AuthError, RenewalError, PendingRequest } from '../models/auth.models';

export interface AuthState {
  // User and tokens
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  idToken: string | null;
  
  // Token metadata
  tokenExpiration: number | null;
  refreshTokenExpiration: number | null;
  tokenType: string;
  
  // Authentication state
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // Renewal state
  isRefreshing: boolean;
  silentRenewalInProgress: boolean;
  lastSilentRenewalAttempt: number | null;
  silentRenewalRetryCount: number;
  
  // Queue management
  pendingRequests: PendingRequest[];
  
  // Error handling
  authErrors: AuthError[];
  renewalErrors: RenewalError[];
  
  // Session tracking
  sessionStartTime: number | null;
  lastActivityTime: number | null;
  
  // Configuration
  initialized: boolean;
}

export const initialAuthState: AuthState = {
  // User and tokens
  user: null,
  accessToken: null,
  refreshToken: null,
  idToken: null,
  
  // Token metadata
  tokenExpiration: null,
  refreshTokenExpiration: null,
  tokenType: 'Bearer',
  
  // Authentication state
  isAuthenticated: false,
  isLoading: false,
  
  // Renewal state
  isRefreshing: false,
  silentRenewalInProgress: false,
  lastSilentRenewalAttempt: null,
  silentRenewalRetryCount: 0,
  
  // Queue management
  pendingRequests: [],
  
  // Error handling
  authErrors: [],
  renewalErrors: [],
  
  // Session tracking
  sessionStartTime: null,
  lastActivityTime: null,
  
  // Configuration
  initialized: false
};

export const AUTH_STATE_KEY = 'auth';