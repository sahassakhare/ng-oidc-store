import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

// For demo purposes, we're not including the full NgRx setup
// In a real application, you would include the store providers
bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    provideHttpClient()
    // TODO: Add NgRx store configuration when integrating with library
    // provideStore({ auth: authReducer }),
    // provideEffects([AuthEffects]),
    // withInterceptors([AuthInterceptor])
  ]
}).catch(err => console.error(err));