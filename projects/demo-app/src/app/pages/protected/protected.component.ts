import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgOidcStoreFacade } from 'ng-oidc-store';

@Component({
  selector: 'app-protected',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <h2>Protected Page</h2>
      <p>This page would normally be protected by the AuthGuard.</p>
      <p>Only authenticated users should be able to access this content.</p>
      
      <div *ngIf="facade.isAuthenticated$ | async" class="alert alert-success">
        ✅ You are authenticated and can access this protected content!
      </div>
      
      <div *ngIf="!(facade.isAuthenticated$ | async)" class="alert alert-error">
        ❌ You need to be authenticated to access this page.
      </div>
    </div>
  `
})
export class ProtectedComponent {
  constructor(public facade: NgOidcStoreFacade) {}
}