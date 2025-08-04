import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, switchMap, filter, take, finalize } from 'rxjs/operators';
import { Store } from '@ngrx/store';

import { AuthState } from '../store/auth.state';
import * as AuthSelectors from '../store/auth.selectors';
import * as AuthActions from '../store/auth.actions';
import { AuthStatus } from '../models/auth.models';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  private isRefreshing = false;
  private refreshTokenSubject: BehaviorSubject<any> = new BehaviorSubject<any>(null);

  constructor(private store: Store<{ auth: AuthState }>) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // Skip authentication for certain URLs
    if (this.shouldSkipAuth(req.url)) {
      return next.handle(req);
    }

    return this.store.select(AuthSelectors.selectAuthStatus).pipe(
      take(1),
      switchMap((authStatus: AuthStatus) => {
        // If user is authenticated and token is valid, add token to request
        if (authStatus.isAuthenticated && !authStatus.isTokenExpired) {
          return this.store.select(AuthSelectors.selectAccessToken).pipe(
            take(1),
            switchMap((accessToken: string | null) => {
              const authReq = this.addTokenToRequest(req, accessToken, 'Bearer');
              return next.handle(authReq).pipe(
                catchError(error => this.handleResponseError(error, req, next))
              );
            })
          );
        }

        // If token is expired, try to refresh
        if (authStatus.isAuthenticated && authStatus.isTokenExpired) {
          return this.handleTokenRefresh(req, next);
        }

        // No authentication required or user not authenticated
        return next.handle(req).pipe(
          catchError(error => this.handleResponseError(error, req, next))
        );
      })
    );
  }

  private shouldSkipAuth(url: string): boolean {
    const skipUrls = [
      '/oauth/token',
      '/oauth/authorize',
      '/oauth/logout',
      '/.well-known/openid_configuration'
    ];

    return skipUrls.some(skipUrl => url.includes(skipUrl));
  }

  private addTokenToRequest(req: HttpRequest<any>, token: string | null, tokenType: string): HttpRequest<any> {
    if (!token) {
      return req;
    }

    return req.clone({
      setHeaders: {
        Authorization: `${tokenType} ${token}`
      }
    });
  }

  private handleResponseError(
    error: HttpErrorResponse,
    req: HttpRequest<any>,
    next: HttpHandler
  ): Observable<HttpEvent<any>> {
    // Handle 401 Unauthorized responses
    if (error.status === 401) {
      return this.handle401Error(req, next);
    }

    // Handle other errors
    if (error.status >= 400) {
      this.store.dispatch(AuthActions.addAuthError({
        error: {
          type: 'network',
          message: `HTTP ${error.status}: ${error.statusText}`,
          details: error,
          timestamp: Date.now(),
          code: error.status.toString()
        }
      }));
    }

    return throwError(() => error);
  }

  private handle401Error(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refreshTokenSubject.next(null);

      return this.store.select(AuthSelectors.selectRefreshToken).pipe(
        take(1),
        switchMap(refreshToken => {
          if (refreshToken) {
            // Trigger token refresh
            this.store.dispatch(AuthActions.refreshTokens());

            // Wait for refresh to complete
            return this.store.select(AuthSelectors.selectIsRefreshing).pipe(
              filter(isRefreshing => !isRefreshing),
              take(1),
              switchMap(() => {
                return this.store.select(AuthSelectors.selectAccessToken).pipe(
                  take(1),
                  switchMap(newAccessToken => {
                    this.refreshTokenSubject.next(newAccessToken);
                    const authReq = this.addTokenToRequest(req, newAccessToken, 'Bearer');
                    return next.handle(authReq);
                  })
                );
              }),
              finalize(() => {
                this.isRefreshing = false;
              })
            );
          } else {
            // No refresh token available, logout user
            this.store.dispatch(AuthActions.logout({ redirectUrl: undefined }));
            this.isRefreshing = false;
            return throwError(() => new Error('Authentication required'));
          }
        })
      );
    } else {
      // Token refresh is already in progress, wait for it to complete
      return this.refreshTokenSubject.pipe(
        filter((token: string | null) => token !== null),
        take(1),
        switchMap((token: string | null) => {
          const authReq = this.addTokenToRequest(req, token, 'Bearer');
          return next.handle(authReq);
        })
      );
    }
  }

  private handleTokenRefresh(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (!this.isRefreshing) {
      this.isRefreshing = true;
      this.refreshTokenSubject.next(null);

      // Trigger silent renewal
      this.store.dispatch(AuthActions.startSilentRenewal());

      // Wait for renewal to complete
      return this.store.select(AuthSelectors.selectSilentRenewalInProgress).pipe(
        filter(inProgress => !inProgress),
        take(1),
        switchMap(() => {
          return this.store.select(AuthSelectors.selectAccessToken).pipe(
            take(1),
            switchMap((accessToken: string | null) => {
              this.refreshTokenSubject.next(accessToken);
              const authReq = this.addTokenToRequest(req, accessToken, 'Bearer');
              return next.handle(authReq);
            })
          );
        }),
        finalize(() => {
          this.isRefreshing = false;
        }),
        catchError(error => {
          this.isRefreshing = false;
          // If silent renewal fails, try regular refresh
          this.store.dispatch(AuthActions.refreshTokens());
          return throwError(() => error);
        })
      );
    } else {
      // Refresh is already in progress, wait for it to complete
      return this.refreshTokenSubject.pipe(
        filter((token: string | null) => token !== null),
        take(1),
        switchMap((token: string | null) => {
          const authReq = this.addTokenToRequest(req, token, 'Bearer');
          return next.handle(authReq);
        })
      );
    }
  }
}