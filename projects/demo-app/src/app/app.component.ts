import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterModule],
  template: `
    <div class="container">
      <header class="card">
        <h1>NgOidcStore Demo Application</h1>
        <p>Demonstration of Angular 18 OIDC library with comprehensive token management</p>
      </header>

      <div class="card">
        <h2>Library Information</h2>
        <p>This demo application showcases the <strong>ng-oidc-store</strong> library structure and capabilities.</p>
        <p>The library provides:</p>
        <ul>
          <li>🔐 Complete OIDC/OAuth2 Authentication Flow</li>
          <li>🔄 Automatic Token Refresh with proactive renewal</li>
          <li>🤫 Silent Renewal with iframe and popup fallback</li>
          <li>📦 NgRx State Management for token lifecycle</li>
          <li>🏪 Configurable Storage options</li>
          <li>🛡️ Route Guards for authentication protection</li>
          <li>🔌 HTTP Interceptor for automatic token attachment</li>
        </ul>
      </div>

      <div class="card">
        <h2>Workspace Structure</h2>
        <p>This Angular workspace contains:</p>
        <ul>
          <li><strong>ng-oidc-store library</strong> - The main authentication library</li>
          <li><strong>demo-app</strong> - This demonstration application</li>
        </ul>
        <p>Build the library with: <code>npm run build:lib</code></p>
        <p>Serve this demo with: <code>npm start</code></p>
      </div>

      <div class="card">
        <h2>Next Steps</h2>
        <p>To use the library in a real application:</p>
        <ol>
          <li>Build the library: <code>npm run build:lib</code></li>
          <li>Install in your app: <code>npm install ng-oidc-store</code></li>
          <li>Configure your OIDC provider settings</li>
          <li>Import <code>NgOidcStoreModule</code> in your app</li>
          <li>Use <code>NgOidcStoreFacade</code> for authentication operations</li>
        </ol>
      </div>

      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    header h1 {
      margin-bottom: 8px;
      color: #007bff;
    }

    header p {
      color: #6c757d;
      margin: 0;
    }

    ul, ol {
      margin: 16px 0;
      padding-left: 24px;
    }

    li {
      margin-bottom: 8px;
    }

    code {
      background-color: #f8f9fa;
      padding: 2px 6px;
      border-radius: 3px;
      font-family: 'Courier New', monospace;
      color: #e83e8c;
    }
  `]
})
export class AppComponent {
  title = 'NgOidcStore Demo';
}