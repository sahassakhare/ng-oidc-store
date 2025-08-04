import { createAction, props } from '@ngrx/store';
import { User, AuthTokens, AuthError, RenewalError, PendingRequest, NgOidcStoreConfig } from '../models/auth.models';

// Initialization
export const initializeAuth = createAction(
  '[Auth] Initialize',
  props<{ config: NgOidcStoreConfig }>()
);

export const initializeAuthSuccess = createAction(
  '[Auth] Initialize Success'
);

export const initializeAuthFailure = createAction(
  '[Auth] Initialize Failure',
  props<{ error: AuthError }>()
);

// Login Actions
export const login = createAction(
  '[Auth] Login',
  props<{ redirectUrl?: string }>()
);

export const loginSuccess = createAction(
  '[Auth] Login Success',
  props<{ 
    user: User;
    tokens: AuthTokens;
    sessionStartTime: number;
  }>()
);

export const loginFailure = createAction(
  '[Auth] Login Failure',
  props<{ error: AuthError }>()
);

// Logout Actions
export const logout = createAction(
  '[Auth] Logout',
  props<{ redirectUrl?: string }>()
);

export const logoutSuccess = createAction(
  '[Auth] Logout Success'
);

export const logoutFailure = createAction(
  '[Auth] Logout Failure',
  props<{ error: AuthError }>()
);

// Token Refresh Actions
export const refreshTokens = createAction(
  '[Auth] Refresh Tokens'
);

export const refreshTokensSuccess = createAction(
  '[Auth] Refresh Tokens Success',
  props<{ 
    tokens: AuthTokens;
    user?: User;
    rotatedRefreshToken?: boolean;
  }>()
);

export const refreshTokensFailure = createAction(
  '[Auth] Refresh Tokens Failure',
  props<{ error: AuthError }>()
);

// Silent Renewal Actions
export const startSilentRenewal = createAction(
  '[Auth] Start Silent Renewal'
);

export const silentRenewalSuccess = createAction(
  '[Auth] Silent Renewal Success',
  props<{ 
    tokens: AuthTokens;
    user?: User;
  }>()
);

export const silentRenewalFailure = createAction(
  '[Auth] Silent Renewal Failure',
  props<{ error: RenewalError }>()
);

export const retryableSilentRenewalFailure = createAction(
  '[Auth] Retryable Silent Renewal Failure',
  props<{ error: RenewalError }>()
);

export const silentRenewalFallbackToPopup = createAction(
  '[Auth] Silent Renewal Fallback To Popup'
);

// Request Queue Actions
export const queueRequest = createAction(
  '[Auth] Queue Request',
  props<{ request: PendingRequest }>()
);

export const processQueuedRequests = createAction(
  '[Auth] Process Queued Requests'
);

export const clearRequestQueue = createAction(
  '[Auth] Clear Request Queue'
);

export const removeRequestFromQueue = createAction(
  '[Auth] Remove Request From Queue',
  props<{ requestId: string }>()
);

// Token Validation Actions
export const validateTokens = createAction(
  '[Auth] Validate Tokens'
);

export const tokensExpired = createAction(
  '[Auth] Tokens Expired'
);

export const refreshTokenExpired = createAction(
  '[Auth] Refresh Token Expired'
);

// Session Management Actions
export const updateLastActivity = createAction(
  '[Auth] Update Last Activity',
  props<{ timestamp: number }>()
);

export const sessionExpired = createAction(
  '[Auth] Session Expired'
);

// Error Handling Actions
export const addAuthError = createAction(
  '[Auth] Add Auth Error',
  props<{ error: AuthError }>()
);

export const clearAuthErrors = createAction(
  '[Auth] Clear Auth Errors'
);

export const addRenewalError = createAction(
  '[Auth] Add Renewal Error',
  props<{ error: RenewalError }>()
);

export const clearRenewalErrors = createAction(
  '[Auth] Clear Renewal Errors'
);

// Storage Actions
export const loadStoredTokens = createAction(
  '[Auth] Load Stored Tokens'
);

export const storeTokens = createAction(
  '[Auth] Store Tokens',
  props<{ tokens: AuthTokens; user?: User }>()
);

export const clearStoredTokens = createAction(
  '[Auth] Clear Stored Tokens'
);

// User Profile Actions
export const loadUserProfile = createAction(
  '[Auth] Load User Profile'
);

export const loadUserProfileSuccess = createAction(
  '[Auth] Load User Profile Success',
  props<{ user: User }>()
);

export const loadUserProfileFailure = createAction(
  '[Auth] Load User Profile Failure',
  props<{ error: AuthError }>()
);