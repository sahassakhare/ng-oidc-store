Create an Angular wrapper library called "ng-oidc-store" that wraps the angular-oidc-auth-client library with comprehensive refresh token and silent renewal capabilities:

## Core Requirements

1. **Library Structure**: Create an Angular library that exposes all functionalities of angular-oidc-auth-client through a clean, type-safe API

2. **NgRx Integration**: Implement complete state management using NgRx with enhanced token lifecycle management

3. **Custom Storage Implementation**: Create a configurable storage service with secure token persistence

## Enhanced Token Management & Silent Renewal

### Refresh Token Flow
- **Automatic Token Refresh**: Implement proactive token refresh before expiration
- **Refresh Token Rotation**: Support refresh token rotation with secure storage updates
- **Concurrent Request Handling**: Queue API requests during token refresh to prevent race conditions
- **Refresh Token Validation**: Validate refresh token integrity and expiration
- **Fallback Strategies**: Handle refresh token expiration with graceful degradation

### Silent Renewal Implementation
- **Hidden IFrame Strategy**: Implement silent renewal using hidden iframe technique
- **Popup Window Fallback**: Provide popup window fallback for iframe-blocked scenarios
- **Cross-Origin Handling**: Manage cross-origin communication for silent renewal
- **Renewal Scheduling**: Smart scheduling based on token expiration time minus buffer
- **Failure Recovery**: Handle silent renewal failures with user-prompted re-authentication

### Advanced Token Lifecycle Management

#### NgRx State Structure
```typescript
interface AuthState {
  // User and tokens
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  idToken: string | null;
  
  // Token metadata
  tokenExpiration: number | null;
  refreshTokenExpiration: number | null;
  tokenType: string;
  
  // Renewal state
  isRefreshing: boolean;
  silentRenewalInProgress: boolean;
  lastSilentRenewalAttempt: number | null;
  silentRenewalRetryCount: number;
  
  // Queue management
  pendingRequests: PendingRequest[];
  
  // Error handling
  authErrors: AuthError[];
  renewalErrors: RenewalError[];
}