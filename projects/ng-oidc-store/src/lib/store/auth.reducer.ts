import { createReducer, on } from '@ngrx/store';
import { initialAuthState } from './auth.state';
import * as AuthActions from './auth.actions';

export const authReducer = createReducer(
  initialAuthState,

  // Initialization
  on(AuthActions.initializeAuth, (state) => ({
    ...state,
    isLoading: true
  })),

  on(AuthActions.initializeAuthSuccess, (state) => ({
    ...state,
    isLoading: false,
    initialized: true
  })),

  on(AuthActions.initializeAuthFailure, (state, { error }) => ({
    ...state,
    isLoading: false,
    authErrors: [...state.authErrors, error]
  })),

  // Login
  on(AuthActions.login, (state) => ({
    ...state,
    isLoading: true
  })),

  on(AuthActions.loginSuccess, (state, { user, tokens, sessionStartTime }) => ({
    ...state,
    isLoading: false,
    isAuthenticated: true,
    user,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken || null,
    idToken: tokens.idToken || null,
    tokenType: tokens.tokenType,
    tokenExpiration: Date.now() + (tokens.expiresIn * 1000),
    sessionStartTime,
    lastActivityTime: Date.now(),
    authErrors: [],
    renewalErrors: []
  })),

  on(AuthActions.loginFailure, (state, { error }) => ({
    ...state,
    isLoading: false,
    isAuthenticated: false,
    authErrors: [...state.authErrors, error]
  })),

  // Logout
  on(AuthActions.logout, (state) => ({
    ...state,
    isLoading: true
  })),

  on(AuthActions.logoutSuccess, (state) => ({
    ...initialAuthState,
    initialized: state.initialized
  })),

  on(AuthActions.logoutFailure, (state, { error }) => ({
    ...state,
    isLoading: false,
    authErrors: [...state.authErrors, error]
  })),

  // Token Refresh
  on(AuthActions.refreshTokens, (state) => ({
    ...state,
    isRefreshing: true
  })),

  on(AuthActions.refreshTokensSuccess, (state, { tokens, user, rotatedRefreshToken }) => ({
    ...state,
    isRefreshing: false,
    accessToken: tokens.accessToken,
    refreshToken: rotatedRefreshToken ? (tokens.refreshToken || null) : state.refreshToken,
    idToken: tokens.idToken || state.idToken,
    tokenType: tokens.tokenType,
    tokenExpiration: Date.now() + (tokens.expiresIn * 1000),
    user: user || state.user,
    lastActivityTime: Date.now(),
    authErrors: state.authErrors.filter(error => error.type !== 'refresh'),
    renewalErrors: []
  })),

  on(AuthActions.refreshTokensFailure, (state, { error }) => ({
    ...state,
    isRefreshing: false,
    authErrors: [...state.authErrors, error]
  })),

  // Silent Renewal
  on(AuthActions.startSilentRenewal, (state) => ({
    ...state,
    silentRenewalInProgress: true,
    lastSilentRenewalAttempt: Date.now()
  })),

  on(AuthActions.silentRenewalSuccess, (state, { tokens, user }) => ({
    ...state,
    silentRenewalInProgress: false,
    silentRenewalRetryCount: 0,
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken || state.refreshToken,
    idToken: tokens.idToken || state.idToken,
    tokenType: tokens.tokenType,
    tokenExpiration: Date.now() + (tokens.expiresIn * 1000),
    user: user || state.user,
    lastActivityTime: Date.now(),
    renewalErrors: []
  })),

  on(AuthActions.silentRenewalFailure, (state, { error }) => ({
    ...state,
    silentRenewalInProgress: false,
    renewalErrors: [...state.renewalErrors, error]
  })),

  on(AuthActions.retryableSilentRenewalFailure, (state, { error }) => ({
    ...state,
    silentRenewalInProgress: false,
    silentRenewalRetryCount: state.silentRenewalRetryCount + 1,
    renewalErrors: [...state.renewalErrors, { ...error, retryCount: state.silentRenewalRetryCount + 1 }]
  })),

  // Request Queue Management
  on(AuthActions.queueRequest, (state, { request }) => ({
    ...state,
    pendingRequests: [...state.pendingRequests, request]
  })),

  on(AuthActions.processQueuedRequests, (state) => state),

  on(AuthActions.clearRequestQueue, (state) => ({
    ...state,
    pendingRequests: []
  })),

  on(AuthActions.removeRequestFromQueue, (state, { requestId }) => ({
    ...state,
    pendingRequests: state.pendingRequests.filter(req => req.id !== requestId)
  })),

  // Token Validation
  on(AuthActions.tokensExpired, (state) => ({
    ...state,
    isAuthenticated: false,
    accessToken: null,
    idToken: null,
    tokenExpiration: null
  })),

  on(AuthActions.refreshTokenExpired, (state) => ({
    ...state,
    isAuthenticated: false,
    refreshToken: null,
    refreshTokenExpiration: null
  })),

  // Session Management
  on(AuthActions.updateLastActivity, (state, { timestamp }) => ({
    ...state,
    lastActivityTime: timestamp
  })),

  on(AuthActions.sessionExpired, (state) => ({
    ...initialAuthState,
    initialized: state.initialized
  })),

  // Error Handling
  on(AuthActions.addAuthError, (state, { error }) => ({
    ...state,
    authErrors: [...state.authErrors, error]
  })),

  on(AuthActions.clearAuthErrors, (state) => ({
    ...state,
    authErrors: []
  })),

  on(AuthActions.addRenewalError, (state, { error }) => ({
    ...state,
    renewalErrors: [...state.renewalErrors, error]
  })),

  on(AuthActions.clearRenewalErrors, (state) => ({
    ...state,
    renewalErrors: []
  })),

  // User Profile
  on(AuthActions.loadUserProfile, (state) => ({
    ...state,
    isLoading: true
  })),

  on(AuthActions.loadUserProfileSuccess, (state, { user }) => ({
    ...state,
    isLoading: false,
    user
  })),

  on(AuthActions.loadUserProfileFailure, (state, { error }) => ({
    ...state,
    isLoading: false,
    authErrors: [...state.authErrors, error]
  }))
);