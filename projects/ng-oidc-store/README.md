# ng-oidc-store

Angular wrapper library for angular-auth-oidc-client with comprehensive refresh token and silent renewal capabilities.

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

## Installation

```bash
npm install ng-oidc-store
```

## Quick Start

```typescript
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
    renewalBuffer: 300
  },
  
  storage: {
    storageType: 'localStorage',
    keyPrefix: 'ng-oidc-store_',
    encryptTokens: true
  }
};

@NgModule({
  imports: [
    NgOidcStoreModule.forRoot(authConfig)
  ]
})
export class AppModule { }
```

For complete documentation, see the main README in the workspace root.