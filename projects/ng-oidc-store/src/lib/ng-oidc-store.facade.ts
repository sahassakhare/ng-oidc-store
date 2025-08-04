import { Injectable } from '@angular/core';
import { Store } from '@ngrx/store';
import { Observable, of } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

import { AuthState } from './store/auth.state';
import * as AuthActions from './store/auth.actions';
import * as AuthSelectors from './store/auth.selectors';
import { 
  AuthError, 
  NgOidcStoreConfig,
  PendingRequest,
  AuthStatus 
} from './models/auth.models';
import { NgOidcStoreService } from './services/ng-oidc-store.service';

/**
 * Facade service that provides a clean, observable-based API for authentication operations.
 * This service wraps the NgRx store and provides reactive streams for all auth-related state.
 */
@Injectable({
  providedIn: 'root'
})
export class NgOidcStoreFacade {

  // Authentication State Observables
  readonly isAuthenticated$ = this.store.select(AuthSelectors.selectIsAuthenticated);
  readonly user$ = this.store.select(AuthSelectors.selectUser);
  readonly accessToken$ = this.store.select(AuthSelectors.selectAccessToken);
  readonly refreshToken$ = this.store.select(AuthSelectors.selectRefreshToken);
  readonly idToken$ = this.store.select(AuthSelectors.selectIdToken);
  readonly tokenType$ = this.store.select(AuthSelectors.selectTokenType);
  
  // Loading States
  readonly isLoading$ = this.store.select(AuthSelectors.selectIsLoading);
  readonly isRefreshing$ = this.store.select(AuthSelectors.selectIsRefreshing);
  readonly silentRenewalInProgress$ = this.store.select(AuthSelectors.selectSilentRenewalInProgress);
  
  // Token Information
  readonly tokenExpiration$ = this.store.select(AuthSelectors.selectTokenExpiration);
  readonly tokenExpirationTime$ = this.store.select(AuthSelectors.selectTokenExpirationTime);
  readonly isTokenExpired$ = this.store.select(AuthSelectors.selectIsTokenExpired);
  readonly timeUntilTokenExpiration$ = this.store.select(AuthSelectors.selectTimeUntilTokenExpiration);
  readonly isTokenExpiringSoon$ = this.store.select(AuthSelectors.selectIsTokenExpiringSoon);
  
  // Session Information
  readonly sessionStartTime$ = this.store.select(AuthSelectors.selectSessionStartTime);
  readonly lastActivityTime$ = this.store.select(AuthSelectors.selectLastActivityTime);
  readonly sessionDuration$ = this.store.select(AuthSelectors.selectSessionDuration);
  
  // Error States
  readonly authErrors$ = this.store.select(AuthSelectors.selectAuthErrors);
  readonly renewalErrors$ = this.store.select(AuthSelectors.selectRenewalErrors);
  readonly latestAuthError$ = this.store.select(AuthSelectors.selectLatestAuthError);
  readonly latestRenewalError$ = this.store.select(AuthSelectors.selectLatestRenewalError);
  
  // Request Queue
  readonly pendingRequests$ = this.store.select(AuthSelectors.selectPendingRequests);
  readonly pendingRequestsCount$ = this.store.select(AuthSelectors.selectPendingRequestsCount);
  
  // Composite States
  readonly authStatus$ = this.store.select(AuthSelectors.selectAuthStatus);
  readonly canMakeRequests$ = this.store.select(AuthSelectors.selectCanMakeRequests);
  readonly authenticationInfo$ = this.store.select(AuthSelectors.selectAuthenticationInfo);
  readonly userDisplayName$ = this.store.select(AuthSelectors.selectUserDisplayName);
  
  // Initialization
  readonly isInitialized$ = this.store.select(AuthSelectors.selectIsInitialized);

  constructor(
    private store: Store<{ auth: AuthState }>,
    private ngOidcStoreService: NgOidcStoreService
  ) {}

  // Initialization Methods
  initialize(config: NgOidcStoreConfig): void {
    this.store.dispatch(AuthActions.initializeAuth({ config }));
  }

  // Authentication Actions
  login(redirectUrl?: string): void {
    this.store.dispatch(AuthActions.login({ redirectUrl }));
  }

  logout(redirectUrl?: string): void {
    this.store.dispatch(AuthActions.logout({ redirectUrl }));
  }

  // Token Management
  refreshTokens(): void {
    this.store.dispatch(AuthActions.refreshTokens());
  }

  startSilentRenewal(): void {
    this.store.dispatch(AuthActions.startSilentRenewal());
  }

  // User Profile
  loadUserProfile(): void {
    this.store.dispatch(AuthActions.loadUserProfile());
  }

  // Session Management
  updateLastActivity(): void {
    this.store.dispatch(AuthActions.updateLastActivity({ 
      timestamp: Date.now() 
    }));
  }

  // Error Management
  clearAuthErrors(): void {
    this.store.dispatch(AuthActions.clearAuthErrors());
  }

  clearRenewalErrors(): void {
    this.store.dispatch(AuthActions.clearRenewalErrors());
  }

  addAuthError(error: AuthError): void {
    this.store.dispatch(AuthActions.addAuthError({ error }));
  }

  // Request Queue Management
  queueRequest(request: PendingRequest): void {
    this.store.dispatch(AuthActions.queueRequest({ request }));
  }

  processQueuedRequests(): void {
    this.store.dispatch(AuthActions.processQueuedRequests());
  }

  clearRequestQueue(): void {
    this.store.dispatch(AuthActions.clearRequestQueue());
  }

  // Enhanced HTTP Methods with automatic token management
  get(url: string, options?: RequestInit): Observable<Response> {
    return this.ngOidcStoreService.makeAuthenticatedRequest(url, {
      ...options,
      method: 'GET'
    });
  }

  post(url: string, body?: any, options?: RequestInit): Observable<Response> {
    return this.ngOidcStoreService.makeAuthenticatedRequest(url, {
      ...options,
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers
      }
    });
  }

  put(url: string, body?: any, options?: RequestInit): Observable<Response> {
    return this.ngOidcStoreService.makeAuthenticatedRequest(url, {
      ...options,
      method: 'PUT',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers
      }
    });
  }

  patch(url: string, body?: any, options?: RequestInit): Observable<Response> {
    return this.ngOidcStoreService.makeAuthenticatedRequest(url, {
      ...options,
      method: 'PATCH',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers
      }
    });
  }

  delete(url: string, options?: RequestInit): Observable<Response> {
    return this.ngOidcStoreService.makeAuthenticatedRequest(url, {
      ...options,
      method: 'DELETE'
    });
  }

  // Utility Methods
  getAuthorizationHeader(): Observable<string | null> {
    return this.store.select(AuthSelectors.selectAuthStatus).pipe(
      map((status: AuthStatus) => {
        if (status.isAuthenticated && !status.isTokenExpired) {
          return this.store.select(state => {
            const auth = state.auth;
            return auth.accessToken ? `${auth.tokenType} ${auth.accessToken}` : null;
          });
        }
        return null;
      }),
      switchMap((result: Observable<string | null> | null) => result || of(null))
    );
  }

  // Storage Management (for advanced use cases)
  clearStoredTokens(): void {
    this.store.dispatch(AuthActions.clearStoredTokens());
  }

  // Session validation
  validateSession(): void {
    this.store.dispatch(AuthActions.validateTokens());
  }
}