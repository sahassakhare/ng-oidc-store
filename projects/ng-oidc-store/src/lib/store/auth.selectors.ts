import { createFeatureSelector, createSelector } from '@ngrx/store';
import { AuthState, AUTH_STATE_KEY } from './auth.state';

export const selectAuthFeature = createFeatureSelector<AuthState>(AUTH_STATE_KEY);

// Basic state selectors
export const selectIsAuthenticated = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.isAuthenticated
);

export const selectUser = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.user
);

export const selectAccessToken = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.accessToken
);

export const selectRefreshToken = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.refreshToken
);

export const selectIdToken = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.idToken
);

export const selectTokenType = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.tokenType
);

export const selectTokenExpiration = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.tokenExpiration
);

export const selectRefreshTokenExpiration = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.refreshTokenExpiration
);

// Loading states
export const selectIsLoading = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.isLoading
);

export const selectIsRefreshing = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.isRefreshing
);

export const selectSilentRenewalInProgress = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.silentRenewalInProgress
);

// Session information
export const selectSessionStartTime = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.sessionStartTime
);

export const selectLastActivityTime = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.lastActivityTime
);

// Error states
export const selectAuthErrors = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.authErrors
);

export const selectRenewalErrors = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.renewalErrors
);

export const selectLatestAuthError = createSelector(
  selectAuthErrors,
  (errors) => errors.length > 0 ? errors[errors.length - 1] : null
);

export const selectLatestRenewalError = createSelector(
  selectRenewalErrors,
  (errors) => errors.length > 0 ? errors[errors.length - 1] : null
);

// Request queue
export const selectPendingRequests = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.pendingRequests
);

export const selectPendingRequestsCount = createSelector(
  selectPendingRequests,
  (requests) => requests.length
);

// Silent renewal state
export const selectLastSilentRenewalAttempt = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.lastSilentRenewalAttempt
);

export const selectSilentRenewalRetryCount = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.silentRenewalRetryCount
);

// Initialization state
export const selectIsInitialized = createSelector(
  selectAuthFeature,
  (state: AuthState) => state.initialized
);

// Computed selectors
export const selectTokenExpirationTime = createSelector(
  selectTokenExpiration,
  (expiration) => expiration ? new Date(expiration) : null
);

export const selectIsTokenExpired = createSelector(
  selectTokenExpiration,
  (expiration) => {
    if (!expiration) return false;
    return Date.now() >= expiration;
  }
);

export const selectTimeUntilTokenExpiration = createSelector(
  selectTokenExpiration,
  (expiration) => {
    if (!expiration) return null;
    const timeLeft = expiration - Date.now();
    return Math.max(0, timeLeft);
  }
);

export const selectIsTokenExpiringSoon = createSelector(
  selectTimeUntilTokenExpiration,
  (timeLeft) => {
    if (timeLeft === null) return false;
    const fiveMinutes = 5 * 60 * 1000; // 5 minutes in milliseconds
    return timeLeft <= fiveMinutes;
  }
);

export const selectSessionDuration = createSelector(
  selectSessionStartTime,
  selectLastActivityTime,
  (startTime, lastActivity) => {
    if (!startTime) return null;
    const endTime = lastActivity || Date.now();
    return endTime - startTime;
  }
);

export const selectUserDisplayName = createSelector(
  selectUser,
  (user) => {
    if (!user) return null;
    return user.name || user.preferred_username || user.email || user.sub;
  }
);

export const selectAuthStatus = createSelector(
  selectIsAuthenticated,
  selectIsLoading,
  selectIsRefreshing,
  selectSilentRenewalInProgress,
  selectIsTokenExpired,
  (isAuthenticated, isLoading, isRefreshing, silentRenewalInProgress, isTokenExpired) => ({
    isAuthenticated,
    isLoading,
    isRefreshing,
    silentRenewalInProgress,
    isTokenExpired,
    isIdle: !isLoading && !isRefreshing && !silentRenewalInProgress
  })
);

export const selectCanMakeRequests = createSelector(
  selectIsAuthenticated,
  selectAccessToken,
  selectIsTokenExpired,
  selectIsRefreshing,
  (isAuthenticated, accessToken, isTokenExpired, isRefreshing) => 
    isAuthenticated && 
    !!accessToken && 
    !isTokenExpired && 
    !isRefreshing
);

export const selectAuthenticationInfo = createSelector(
  selectUser,
  selectTokenType,
  selectTokenExpiration,
  selectSessionStartTime,
  selectLastActivityTime,
  (user, tokenType, tokenExpiration, sessionStartTime, lastActivityTime) => ({
    user,
    tokenType,
    tokenExpiration,
    sessionStartTime,
    lastActivityTime,
    sessionDuration: sessionStartTime ? (lastActivityTime || Date.now()) - sessionStartTime : null
  })
);