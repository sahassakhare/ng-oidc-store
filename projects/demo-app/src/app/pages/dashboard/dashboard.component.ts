import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <h2>Dashboard</h2>
      <p>Welcome to the NgOidcStore demo dashboard!</p>
      <p>This page demonstrates the library's basic functionality and state management.</p>
    </div>
  `
})
export class DashboardComponent {}