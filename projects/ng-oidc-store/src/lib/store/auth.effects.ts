import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of, timer, EMPTY } from 'rxjs';
import { 
  switchMap, 
  map, 
  catchError, 
  withLatestFrom, 
  filter,
  delay
} from 'rxjs/operators';

import * as AuthActions from './auth.actions';
import { AuthState } from './auth.state';
import { StorageService } from '../services/storage.service';
import { SilentRenewalService } from '../services/silent-renewal.service';
import { RenewalSchedulerService } from '../services/renewal-scheduler.service';
import { NgOidcStoreService } from '../services/ng-oidc-store.service';
import { AuthError, RenewalError } from '../models/auth.models';

@Injectable()
export class AuthEffects {

  constructor(
    private actions$: Actions,
    private store: Store<{ auth: AuthState }>,
    private ngOidcStoreService: NgOidcStoreService,
    private storageService: StorageService,
    private silentRenewalService: SilentRenewalService,
    private renewalSchedulerService: RenewalSchedulerService
  ) {}

  // Initialize Auth
  initializeAuth$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.initializeAuth),
      switchMap(({ config }) =>
        this.ngOidcStoreService.initialize(config).pipe(
          switchMap(() => {
            // Try to load stored tokens
            const storedTokens = this.storageService.getStoredTokens();
            const storedUser = this.storageService.getStoredUser();

            if (storedTokens && !this.storageService.isTokenExpired(storedTokens)) {
              return of(AuthActions.loginSuccess({
                user: storedUser!,
                tokens: storedTokens,
                sessionStartTime: Date.now()
              }));
            } else {
              return of(AuthActions.initializeAuthSuccess());
            }
          }),
          catchError(error => of(AuthActions.initializeAuthFailure({
            error: this.createAuthError('initialization', error)
          })))
        )
      )
    )
  );

  // Login
  login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.login),
      switchMap(({ redirectUrl }) =>
        this.ngOidcStoreService.login(redirectUrl).pipe(
          map(result => AuthActions.loginSuccess({
            user: result.user,
            tokens: result.tokens,
            sessionStartTime: Date.now()
          })),
          catchError(error => of(AuthActions.loginFailure({
            error: this.createAuthError('login', error)
          })))
        )
      )
    )
  );

  // Store tokens on successful login
  storeTokensOnLogin$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loginSuccess),
      map(({ user, tokens }) => {
        this.storageService.storeTokens(tokens);
        this.storageService.storeUser(user);
        return AuthActions.storeTokens({ tokens, user });
      })
    ),
    { dispatch: false }
  );

  // Schedule renewal on login success
  scheduleRenewalOnLogin$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loginSuccess),
      map(({ tokens }) => {
        const expirationTime = Date.now() + (tokens.expiresIn * 1000);
        this.renewalSchedulerService.scheduleRenewal(
          expirationTime,
          () => this.store.dispatch(AuthActions.startSilentRenewal())
        );
        return { type: 'NO_ACTION' };
      })
    ),
    { dispatch: false }
  );

  // Logout
  logout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.logout),
      switchMap(({ redirectUrl }) =>
        this.ngOidcStoreService.logout(redirectUrl).pipe(
          map(() => AuthActions.logoutSuccess()),
          catchError(error => of(AuthActions.logoutFailure({
            error: this.createAuthError('logout', error)
          })))
        )
      )
    )
  );

  // Clear storage on logout
  clearStorageOnLogout$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.logoutSuccess),
      map(() => {
        this.storageService.clearAll();
        this.renewalSchedulerService.stopScheduledRenewal();
        return { type: 'NO_ACTION' };
      })
    ),
    { dispatch: false }
  );

  // Refresh Tokens
  refreshTokens$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.refreshTokens),
      withLatestFrom(this.store.select(state => state.auth)),
      switchMap(([, authState]) => {
        if (!authState.refreshToken) {
          return of(AuthActions.refreshTokensFailure({
            error: this.createAuthError('refresh', 'No refresh token available')
          }));
        }

        return this.ngOidcStoreService.refreshTokens(authState.refreshToken).pipe(
          map(result => {
            // Store updated tokens
            this.storageService.storeTokens(result.tokens);
            if (result.user) {
              this.storageService.storeUser(result.user);
            }

            // Schedule next renewal
            const expirationTime = Date.now() + (result.tokens.expiresIn * 1000);
            this.renewalSchedulerService.scheduleRenewal(
              expirationTime,
              () => this.store.dispatch(AuthActions.startSilentRenewal())
            );

            return AuthActions.refreshTokensSuccess({
              tokens: result.tokens,
              user: result.user,
              rotatedRefreshToken: !!result.tokens.refreshToken
            });
          }),
          catchError(() => {
            // If refresh fails, try silent renewal
            return of(AuthActions.startSilentRenewal());
          })
        );
      })
    )
  );

  // Process queued requests after successful token refresh
  processQueueOnRefreshSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.refreshTokensSuccess),
      map(() => AuthActions.processQueuedRequests())
    )
  );

  // Silent Renewal
  silentRenewal$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.startSilentRenewal),
      withLatestFrom(this.store.select(state => state.auth)),
      switchMap(() => {
        const authorizeUrl = this.ngOidcStoreService.getAuthorizeUrl();
        
        return this.silentRenewalService.attemptSilentRenewal(authorizeUrl).pipe(
          map(tokens => {
            // Store updated tokens
            this.storageService.storeTokens(tokens);

            // Schedule next renewal
            const expirationTime = Date.now() + (tokens.expiresIn * 1000);
            this.renewalSchedulerService.scheduleRenewal(
              expirationTime,
              () => this.store.dispatch(AuthActions.startSilentRenewal())
            );

            return AuthActions.silentRenewalSuccess({ tokens });
          }),
          catchError(error => {
            const renewalError = error as RenewalError;
            
            // Check if we should retry
            if (renewalError.retryCount < renewalError.maxRetries) {
              // Schedule retry
              const retryDelay = Math.pow(2, renewalError.retryCount) * 1000; // Exponential backoff
              
              return timer(retryDelay).pipe(
                map(() => AuthActions.retryableSilentRenewalFailure({
                  error: {
                    ...renewalError,
                    retryCount: renewalError.retryCount + 1,
                    nextRetryAt: Date.now() + retryDelay
                  }
                }))
              );
            } else {
              // Max retries reached, try refresh token
              return of(AuthActions.refreshTokens());
            }
          })
        );
      })
    )
  );

  // Retry silent renewal
  retrySilentRenewal$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.retryableSilentRenewalFailure),
      delay(1000), // Additional delay for safety
      map(() => AuthActions.startSilentRenewal())
    )
  );

  // Process queued requests after successful silent renewal
  processQueueOnSilentRenewalSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.silentRenewalSuccess),
      map(() => AuthActions.processQueuedRequests())
    )
  );

  // Process Queued Requests
  processQueuedRequests$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.processQueuedRequests),
      withLatestFrom(this.store.select(state => state.auth)),
      switchMap(([, authState]) => {
        if (authState.pendingRequests.length === 0) {
          return EMPTY;
        }

        // Process each request
        return authState.pendingRequests.map(request => {
          // Resolve the request with updated token
          request.resolve({
            ...request,
            headers: {
              ...request.headers,
              'Authorization': `${authState.tokenType} ${authState.accessToken}`
            }
          });

          return AuthActions.removeRequestFromQueue({ requestId: request.id });
        });
      })
    )
  );

  // Load User Profile
  loadUserProfile$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loadUserProfile),
      withLatestFrom(this.store.select(state => state.auth)),
      switchMap(([, authState]) => {
        if (!authState.accessToken) {
          return of(AuthActions.loadUserProfileFailure({
            error: this.createAuthError('profile', 'No access token available')
          }));
        }

        return this.ngOidcStoreService.getUserProfile(authState.accessToken).pipe(
          map(user => {
            this.storageService.storeUser(user);
            return AuthActions.loadUserProfileSuccess({ user });
          }),
          catchError(error => of(AuthActions.loadUserProfileFailure({
            error: this.createAuthError('profile', error)
          })))
        );
      })
    )
  );

  // Token validation timer
  tokenValidation$ = createEffect(() =>
    timer(0, 30000).pipe( // Check every 30 seconds
      withLatestFrom(this.store.select(state => state.auth)),
      filter(([, authState]) => authState.isAuthenticated && !!authState.tokenExpiration),
      switchMap(([, authState]) => {
        const now = Date.now();
        
        if (authState.tokenExpiration! <= now) {
          return of(AuthActions.tokensExpired());
        }

        // Check if renewal should be triggered
        if (this.renewalSchedulerService.shouldRenewNow(authState.tokenExpiration!)) {
          return of(AuthActions.startSilentRenewal());
        }

        return EMPTY;
      })
    )
  );

  private createAuthError(type: string, details: any): AuthError {
    return {
      type: type as any,
      message: `Authentication error: ${type}`,
      details,
      timestamp: Date.now(),
      code: typeof details === 'object' ? details.code : undefined
    };
  }
}