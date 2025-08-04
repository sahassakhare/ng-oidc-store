# NgOidcStore Workspace

Angular 18 workspace containing the ng-oidc-store library and demo application.

This workspace demonstrates how to build, test, and use the ng-oidc-store library - an Angular wrapper for angular-auth-oidc-client with comprehensive refresh token and silent renewal capabilities.

## Features

- 🔐 **Complete OIDC/OAuth2 Authentication Flow**
- 🔄 **Automatic Token Refresh** with proactive renewal
- 🔄 **Refresh Token Rotation** support
- 🤫 **Silent Renewal** with iframe and popup fallback strategies
- 📦 **NgRx State Management** for token lifecycle
- 🏪 **Configurable Storage** (localStorage, sessionStorage, memory, custom)
- 🛡️ **Route Guards** for authentication protection
- 🔌 **HTTP Interceptor** for automatic token attachment
- 📡 **Request Queueing** during token refresh
- ⚡ **Concurrent Request Handling**
- 🛠️ **TypeScript First** with comprehensive type definitions

## Workspace Structure

```
ng-oidc-store-workspace/
├── projects/
│   ├── ng-oidc-store/           # The main library
│   │   ├── src/lib/             # Library source code
│   │   ├── package.json         # Library package configuration
│   │   └── README.md            # Library documentation
│   └── demo-app/                # Demo application
│       ├── src/app/             # Demo app source code
│       └── tsconfig.app.json    # App-specific TypeScript config
├── dist/                        # Build output directory
├── angular.json                 # Workspace configuration
├── package.json                 # Workspace dependencies
└── README.md                    # This file
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Build the Library

```bash
npm run build:lib
```

### 3. Serve the Demo Application

```bash
npm start
```

### 4. Available Scripts

- `npm start` - Serve demo application
- `npm run build:lib` - Build the library
- `npm run build:demo` - Build the demo application  
- `npm run build:all` - Build both library and demo
- `npm run watch` - Build library in watch mode
- `npm run test:lib` - Test the library
- `npm run test:demo` - Test the demo app
- `npm run lint:lib` - Lint the library
- `npm run lint:demo` - Lint the demo app

## Library Installation

```bash
npm install ng-oidc-store
```

## Basic Setup

### 1. Import NgOidcStoreModule

```typescript
import { NgModule } from '@angular/core';
import { StoreModule } from '@ngrx/store';
import { EffectsModule } from '@ngrx/effects';
import { NgOidcStoreModule, NgOidcStoreConfig } from 'ng-oidc-store';

const authConfig: NgOidcStoreConfig = {
  clientId: 'your-client-id',
  authority: 'https://your-oidc-provider.com',
  redirectUri: 'http://localhost:4200/callback',
  scope: 'openid profile email',
  responseType: 'code',
  automaticSilentRenew: true,
  refreshTokenEnabled: true,
  refreshTokenRotation: true,
  loadUserInfo: true,
  logLevel: 'info',
  
  silentRenewal: {
    useIframe: true,
    iframeTimeoutMs: 10000,
    usePopupFallback: true,
    popupTimeoutMs: 15000,
    maxRetries: 3,
    retryDelayMs: 1000,
    renewalBuffer: 300 // seconds before expiration
  },
  
  storage: {
    storageType: 'localStorage',
    keyPrefix: 'ng-oidc-store_',
    encryptTokens: true
  }
};

@NgModule({
  imports: [
    StoreModule.forRoot({}),
    EffectsModule.forRoot([]),
    NgOidcStoreModule.forRoot(authConfig)
  ]
})
export class AppModule { }
```

### 2. Initialize in App Component

```typescript
import { Component, OnInit } from '@angular/core';
import { NgOidcStoreFacade } from 'ng-oidc-store';

@Component({
  selector: 'app-root',
  template: `
    <div *ngIf="facade.isInitialized$ | async">
      <div *ngIf="facade.isAuthenticated$ | async; else loginTemplate">
        <p>Welcome {{ facade.userDisplayName$ | async }}!</p>
        <button (click)="logout()">Logout</button>
      </div>
      <ng-template #loginTemplate>
        <button (click)="login()">Login</button>
      </ng-template>
    </div>
  `
})
export class AppComponent implements OnInit {
  
  constructor(public facade: NgOidcStoreFacade) {}
  
  ngOnInit() {
    // Initialization is automatic when using NgOidcStoreModule.forRoot()
  }
  
  login() {
    this.facade.login();
  }
  
  logout() {
    this.facade.logout();
  }
}
```

## Advanced Usage

### Using Route Guards

```typescript
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard, AnonymousGuard } from 'ng-oidc-store';

const routes: Routes = [
  {
    path: 'dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [AnonymousGuard]
  },
  {
    path: 'admin',
    loadChildren: () => import('./admin/admin.module').then(m => m.AdminModule),
    canLoad: [AuthGuard]
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)]
})
export class AppRoutingModule { }
```

### HTTP Interceptor Setup

```typescript
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from 'ng-oidc-store';

@NgModule({
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ]
})
export class AppModule { }
```

### Using the Facade Service

```typescript
import { Component, OnInit } from '@angular/core';
import { NgOidcStoreFacade } from 'ng-oidc-store';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-user-profile',
  template: `
    <div *ngIf="authStatus$ | async as status">
      <div *ngIf="status.isAuthenticated">
        <h2>User Profile</h2>
        <div *ngIf="userInfo$ | async as user">
          <p>Name: {{ user.name }}</p>
          <p>Email: {{ user.email }}</p>
        </div>
        
        <div class="token-info">
          <p>Token expires in: {{ timeUntilExpiration$ | async | date:'mm:ss' }}</p>
          <p *ngIf="status.isTokenExpiringSoon" class="warning">
            Token expiring soon!
          </p>
        </div>
        
        <div class="actions">
          <button (click)="refreshToken()" [disabled]="status.isRefreshing">
            {{ status.isRefreshing ? 'Refreshing...' : 'Refresh Token' }}
          </button>
          <button (click)="loadProfile()">Reload Profile</button>
        </div>
      </div>
    </div>
  `
})
export class UserProfileComponent implements OnInit {
  
  authStatus$ = this.facade.authStatus$;
  userInfo$ = this.facade.user$;
  timeUntilExpiration$ = this.facade.timeUntilTokenExpiration$;
  
  constructor(private facade: NgOidcStoreFacade) {}
  
  ngOnInit() {
    // Component automatically receives real-time auth updates
  }
  
  refreshToken() {
    this.facade.refreshTokens();
  }
  
  loadProfile() {
    this.facade.loadUserProfile();
  }
}
```

### Making Authenticated HTTP Requests

```typescript
import { Component } from '@angular/core';
import { NgOidcStoreFacade } from 'ng-oidc-store';

@Component({
  selector: 'app-data-service',
  template: `...`
})
export class DataServiceComponent {
  
  constructor(private facade: NgOidcStoreFacade) {}
  
  loadData() {
    // Using facade HTTP methods (automatic token handling)
    this.facade.get('/api/data').subscribe(response => {
      console.log('Data loaded:', response);
    });
    
    // POST with automatic token and JSON handling
    this.facade.post('/api/data', { name: 'New Item' }).subscribe(response => {
      console.log('Data created:', response);
    });
  }
  
  // Alternative: Manual token handling
  loadDataManually() {
    this.facade.getAuthorizationHeader().subscribe(authHeader => {
      if (authHeader) {
        // Use authHeader in your HTTP requests
        const headers = { 'Authorization': authHeader };
        // Make your HTTP request with headers
      }
    });
  }
}
```

## Configuration Options

### NgOidcStoreConfig

```typescript
interface NgOidcStoreConfig {
  // OIDC Configuration
  clientId: string;
  authority: string;
  redirectUri: string;
  scope: string;
  responseType: string;
  
  // Feature flags
  automaticSilentRenew: boolean;
  refreshTokenEnabled: boolean;
  refreshTokenRotation: boolean;
  loadUserInfo: boolean;
  
  // Logging
  logLevel: 'debug' | 'info' | 'warn' | 'error' | 'none';
  
  // Silent renewal configuration
  silentRenewal: {
    useIframe: boolean;
    iframeTimeoutMs: number;
    usePopupFallback: boolean;
    popupTimeoutMs: number;
    maxRetries: number;
    retryDelayMs: number;
    renewalBuffer: number; // seconds
  };
  
  // Storage configuration
  storage: {
    storageType: 'localStorage' | 'sessionStorage' | 'memory' | 'custom';
    keyPrefix: string;
    encryptTokens: boolean;
    customStorage?: Storage;
  };
}
```

## State Management

The library uses NgRx for complete state management. You can access the auth state directly:

```typescript
import { Store } from '@ngrx/store';
import { AuthState, selectIsAuthenticated, selectUser } from 'ng-oidc-store';

@Component({...})
export class MyComponent {
  
  constructor(private store: Store<{ auth: AuthState }>) {}
  
  checkAuth() {
    this.store.select(selectIsAuthenticated).subscribe(isAuth => {
      console.log('Is authenticated:', isAuth);
    });
    
    this.store.select(selectUser).subscribe(user => {
      console.log('Current user:', user);
    });
  }
}
```

## Error Handling

```typescript
@Component({...})
export class ErrorHandlingComponent {
  
  authErrors$ = this.facade.authErrors$;
  renewalErrors$ = this.facade.renewalErrors$;
  
  constructor(private facade: NgOidcStoreFacade) {}
  
  clearErrors() {
    this.facade.clearAuthErrors();
    this.facade.clearRenewalErrors();
  }
}
```

## Migration from angular-auth-oidc-client

This library is designed as a drop-in replacement with enhanced features:

1. Replace `angular-auth-oidc-client` imports with `ng-oidc-store`
2. Update configuration to use `NgOidcStoreConfig`
3. Use `NgOidcStoreFacade` instead of direct OIDC client calls
4. Enjoy automatic token management and state persistence!

## Best Practices

1. **Use the Facade**: Always use `NgOidcStoreFacade` for authentication operations
2. **Handle Loading States**: Show loading indicators during auth operations
3. **Error Handling**: Subscribe to error streams and handle them appropriately
4. **Security**: Enable token encryption in production environments
5. **Performance**: Use `OnPush` change detection with async pipe for optimal performance

## License

MIT License - see LICENSE file for details.