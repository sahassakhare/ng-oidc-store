import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <h2>Authentication Callback</h2>
      <p>Processing authentication response...</p>
      <p>This page would normally handle the OIDC callback from the identity provider.</p>
    </div>
  `
})
export class CallbackComponent {}