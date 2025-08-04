import { Injectable } from '@angular/core';
import { Observable, throwError, of, BehaviorSubject, from } from 'rxjs';
import { map, switchMap, catchError, tap, take } from 'rxjs/operators';
import { Store } from '@ngrx/store';

// Note: This would normally import from 'angular-auth-oidc-client'
// For now, we'll create interfaces that match the expected API
interface OidcClient {
  authorize(): Promise<any>;
  handleCallback(): Promise<any>;
  logout(redirectUrl?: string): Promise<void>;
  refreshTokens(refreshToken: string): Promise<any>;
  getUserInfo(accessToken: string): Promise<any>;
}

import { 
  NgOidcStoreConfig, 
  AuthTokens, 
  User, 
  AuthError,
  PendingRequest 
} from '../models/auth.models';
import { StorageService } from './storage.service';
import { SilentRenewalService } from './silent-renewal.service';
import { RenewalSchedulerService } from './renewal-scheduler.service';
import { AuthState } from '../store/auth.state';
import * as AuthActions from '../store/auth.actions';

@Injectable({
  providedIn: 'root'
})
export class NgOidcStoreService {
  private config!: NgOidcStoreConfig;
  private oidcClient!: OidcClient;
  private requestQueue: Map<string, PendingRequest> = new Map();
  private isRefreshingToken = false;
  private tokenRefreshSubject = new BehaviorSubject<boolean>(false);

  constructor(
    private store: Store<{ auth: AuthState }>,
    private storageService: StorageService,
    private silentRenewalService: SilentRenewalService,
    private renewalSchedulerService: RenewalSchedulerService
  ) {}

  initialize(config: NgOidcStoreConfig): Observable<void> {
    this.config = config;

    // Initialize services
    this.storageService.initialize(config.storage);
    this.silentRenewalService.initialize(config.silentRenewal);
    this.renewalSchedulerService.initialize(config.silentRenewal);

    // Initialize OIDC client (this would use the actual angular-auth-oidc-client)
    return this.initializeOidcClient(config).pipe(
      tap(() => {
        this.setupAutomaticRenewal();
      }),
      catchError(error => throwError(() => this.createAuthError('initialization', error)))
    );
  }

  private initializeOidcClient(config: NgOidcStoreConfig): Observable<void> {
    return new Observable<void>(observer => {
      try {
        // This would normally initialize the actual angular-auth-oidc-client
        // For now, we'll create a mock implementation
        this.oidcClient = new MockOidcClient(config);
        observer.next();
        observer.complete();
      } catch (error) {
        observer.error(error);
      }
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  login(_redirectUrl?: string): Observable<{ user: User; tokens: AuthTokens }> {
    return from(this.oidcClient.authorize()).pipe(
      map(result => ({
        user: this.mapToUser(result.user),
        tokens: this.mapToTokens(result.tokens)
      })),
      catchError(error => throwError(() => this.createAuthError('login', error)))
    );
  }

  logout(_redirectUrl?: string): Observable<void> {
    return from(this.oidcClient.logout(_redirectUrl)).pipe(
      tap(() => {
        this.renewalSchedulerService.stopScheduledRenewal();
        this.silentRenewalService.cleanup();
        this.clearRequestQueue();
      }),
      catchError(error => throwError(() => this.createAuthError('logout', error)))
    );
  }

  refreshTokens(_refreshToken: string): Observable<{ tokens: AuthTokens; user?: User }> {
    if (this.isRefreshingToken) {
      // Return the current refresh operation
      return this.tokenRefreshSubject.pipe(
        switchMap(() => this.getStoredTokensObservable())
      );
    }

    this.isRefreshingToken = true;
    this.tokenRefreshSubject.next(true);

    return from(this.oidcClient.refreshTokens(_refreshToken)).pipe(
      map(result => ({
        tokens: this.mapToTokens(result.tokens),
        user: result.user ? this.mapToUser(result.user) : undefined
      })),
      tap(() => {
        this.isRefreshingToken = false;
        this.tokenRefreshSubject.next(false);
      }),
      catchError(error => {
        this.isRefreshingToken = false;
        this.tokenRefreshSubject.next(false);
        return throwError(() => this.createAuthError('refresh', error));
      })
    );
  }

  getUserProfile(_accessToken: string): Observable<User> {
    return from(this.oidcClient.getUserInfo(_accessToken)).pipe(
      map(userInfo => this.mapToUser(userInfo)),
      catchError(error => throwError(() => this.createAuthError('profile', error)))
    );
  }

  getAuthorizeUrl(): string {
    // This would generate the authorize URL for silent renewal
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: this.config.responseType,
      scope: this.config.scope,
      prompt: 'none' // Silent renewal
    });

    return `${this.config.authority}/authorize?${params.toString()}`;
  }

  // Enhanced request handling with automatic token refresh
  makeAuthenticatedRequest(
    url: string,
    options: RequestInit = {}
  ): Observable<Response> {
    return this.store.select((state: { auth: AuthState }) => state.auth).pipe(
      take(1),
      switchMap((authState: AuthState) => {
        if (!authState.isAuthenticated || !authState.accessToken) {
          return throwError(() => this.createAuthError('request', 'Not authenticated'));
        }

        // Check if token needs refresh
        if (this.shouldRefreshToken(authState.tokenExpiration)) {
          return this.queueRequestAndRefresh(url, options);
        }

        // Make request with current token
        return this.makeRequestWithToken(url, options, authState.accessToken, authState.tokenType);
      })
    );
  }

  private shouldRefreshToken(tokenExpiration: number | null): boolean {
    if (!tokenExpiration) return false;
    
    const now = Date.now();
    const timeUntilExpiration = tokenExpiration - now;
    const refreshBuffer = 60000; // 1 minute buffer
    
    return timeUntilExpiration <= refreshBuffer;
  }

  private queueRequestAndRefresh(url: string, options: RequestInit): Observable<Response> {
    return new Observable<Response>(observer => {
      const requestId = this.generateRequestId();
      const pendingRequest: PendingRequest = {
        id: requestId,
        url,
        method: options.method || 'GET',
        headers: options.headers as Record<string, string> || {},
        body: options.body,
        timestamp: Date.now(),
        resolve: (response: Response) => {
          observer.next(response);
          observer.complete();
        },
        reject: (error: any) => {
          observer.error(error);
        }
      };

      // Queue the request
      this.store.dispatch(AuthActions.queueRequest({ request: pendingRequest }));

      // Trigger token refresh if not already in progress
      if (!this.isRefreshingToken) {
        this.store.dispatch(AuthActions.refreshTokens());
      }
    });
  }

  private makeRequestWithToken(
    url: string,
    options: RequestInit,
    accessToken: string,
    tokenType: string
  ): Observable<Response> {
    const headers = new Headers(options.headers);
    headers.set('Authorization', `${tokenType} ${accessToken}`);

    const requestOptions: RequestInit = {
      ...options,
      headers
    };

    return from(fetch(url, requestOptions)).pipe(
      catchError(error => {
        if (error.status === 401) {
          // Token might be invalid, trigger refresh
          this.store.dispatch(AuthActions.refreshTokens());
        }
        return throwError(() => error);
      })
    );
  }

  private setupAutomaticRenewal(): void {
    if (this.config.automaticSilentRenew) {
      // Set up renewal based on stored tokens
      const storedTokens = this.storageService.getStoredTokens();
      if (storedTokens && !this.storageService.isTokenExpired(storedTokens)) {
        const expirationTime = this.storageService.getTokenExpirationTime();
        if (expirationTime) {
          this.renewalSchedulerService.scheduleRenewal(
            expirationTime,
            () => this.store.dispatch(AuthActions.startSilentRenewal())
          );
        }
      }
    }
  }

  private getStoredTokensObservable(): Observable<{ tokens: AuthTokens; user?: User }> {
    const tokens = this.storageService.getStoredTokens();
    const user = this.storageService.getStoredUser();
    
    if (tokens) {
      return of({ tokens, user: user || undefined });
    } else {
      return throwError(() => this.createAuthError('storage', 'No stored tokens found'));
    }
  }

  private clearRequestQueue(): void {
    this.requestQueue.clear();
    this.store.dispatch(AuthActions.clearRequestQueue());
  }

  private generateRequestId(): string {
    return Math.random().toString(36).substring(2, 11);
  }

  private mapToUser(userInfo: any): User {
    return {
      sub: userInfo.sub,
      name: userInfo.name,
      email: userInfo.email,
      preferred_username: userInfo.preferred_username,
      given_name: userInfo.given_name,
      family_name: userInfo.family_name,
      ...userInfo
    };
  }

  private mapToTokens(tokenInfo: any): AuthTokens {
    return {
      accessToken: tokenInfo.access_token,
      refreshToken: tokenInfo.refresh_token,
      idToken: tokenInfo.id_token,
      tokenType: tokenInfo.token_type || 'Bearer',
      expiresIn: tokenInfo.expires_in,
      scope: tokenInfo.scope
    };
  }

  private createAuthError(type: string, details: any): AuthError {
    return {
      type: type as any,
      message: `NgOidcStore error: ${type}`,
      details,
      timestamp: Date.now(),
      code: typeof details === 'object' ? details.code : undefined
    };
  }
}

// Mock implementation for demonstration
// In a real implementation, this would be replaced with actual angular-auth-oidc-client integration
class MockOidcClient implements OidcClient {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  constructor(_config: NgOidcStoreConfig) {}

  async authorize(): Promise<any> {
    // Mock implementation
    return {
      user: {
        sub: 'mock-user-123',
        name: 'Mock User',
        email: 'mock@example.com'
      },
      tokens: {
        access_token: 'mock-access-token',
        refresh_token: 'mock-refresh-token',
        id_token: 'mock-id-token',
        token_type: 'Bearer',
        expires_in: 3600
      }
    };
  }

  async handleCallback(): Promise<any> {
    // Mock implementation
    return this.authorize();
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async logout(_redirectUrl?: string): Promise<void> {
    // Mock implementation
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async refreshTokens(_refreshToken: string): Promise<any> {
    // Mock implementation with token rotation
    return {
      tokens: {
        access_token: 'new-mock-access-token',
        refresh_token: 'new-mock-refresh-token', // Rotated refresh token
        id_token: 'new-mock-id-token',
        token_type: 'Bearer',
        expires_in: 3600
      }
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getUserInfo(_accessToken: string): Promise<any> {
    // Mock implementation
    return {
      sub: 'mock-user-123',
      name: 'Mock User',
      email: 'mock@example.com',
      preferred_username: 'mockuser',
      given_name: 'Mock',
      family_name: 'User'
    };
  }
}