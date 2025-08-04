import { Injectable } from '@angular/core';
import { CanActivate, CanActivateChild, CanLoad, Router, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { map, take, switchMap, filter } from 'rxjs/operators';
import { Store } from '@ngrx/store';

import { AuthState } from '../store/auth.state';
import * as AuthSelectors from '../store/auth.selectors';
import * as AuthActions from '../store/auth.actions';
import { AuthStatus } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate, CanActivateChild, CanLoad {

  constructor(
    private store: Store<{ auth: AuthState }>,
    private router: Router
  ) {}

  canActivate(): Observable<boolean | UrlTree> {
    return this.checkAuthentication();
  }

  canActivateChild(): Observable<boolean | UrlTree> {
    return this.checkAuthentication();
  }

  canLoad(): Observable<boolean> {
    return this.checkAuthentication().pipe(
      map(result => typeof result === 'boolean' ? result : false)
    );
  }

  private checkAuthentication(): Observable<boolean | UrlTree> {
    return this.store.select(AuthSelectors.selectIsInitialized).pipe(
      take(1),
      switchMap(isInitialized => {
        if (!isInitialized) {
          // Wait for initialization to complete
          return this.store.select(AuthSelectors.selectIsInitialized).pipe(
            filter((initialized: boolean) => initialized),
            take(1),
            switchMap(() => this.performAuthCheck())
          );
        }
        return this.performAuthCheck();
      })
    );
  }

  private performAuthCheck(): Observable<boolean | UrlTree> {
    return this.store.select(AuthSelectors.selectAuthStatus).pipe(
      take(1),
      map((authStatus: AuthStatus) => {
        // If user is authenticated and token is valid
        if (authStatus.isAuthenticated && !authStatus.isTokenExpired) {
          // Update last activity
          this.store.dispatch(AuthActions.updateLastActivity({ 
            timestamp: Date.now() 
          }));
          return true;
        }

        // If token is expired but user was authenticated, try silent renewal
        if (authStatus.isAuthenticated && authStatus.isTokenExpired) {
          this.store.dispatch(AuthActions.startSilentRenewal());
          // Redirect to login as fallback
          return this.router.createUrlTree(['/login']);
        }

        // Not authenticated, redirect to login
        return this.router.createUrlTree(['/login']);
      })
    );
  }
}

@Injectable({
  providedIn: 'root'
})
export class AnonymousGuard implements CanActivate {

  constructor(
    private store: Store<{ auth: AuthState }>,
    private router: Router
  ) {}

  canActivate(): Observable<boolean | UrlTree> {
    return this.store.select(AuthSelectors.selectIsAuthenticated).pipe(
      take(1),
      map(isAuthenticated => {
        if (isAuthenticated) {
          // User is authenticated, redirect to home or dashboard
          return this.router.createUrlTree(['/']);
        }
        return true; // Allow access to anonymous routes
      })
    );
  }
}