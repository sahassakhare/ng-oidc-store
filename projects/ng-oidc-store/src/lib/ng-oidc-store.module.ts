import { NgModule, ModuleWithProviders, InjectionToken } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreModule } from '@ngrx/store';
import { EffectsModule } from '@ngrx/effects';

import { NgOidcStoreConfig } from './models/auth.models';
import { authReducer } from './store/auth.reducer';
import { AuthEffects } from './store/auth.effects';
import { AUTH_STATE_KEY } from './store/auth.state';

import { NgOidcStoreService } from './services/ng-oidc-store.service';
import { StorageService } from './services/storage.service';
import { SilentRenewalService } from './services/silent-renewal.service';
import { RenewalSchedulerService } from './services/renewal-scheduler.service';

export const NG_OIDC_STORE_CONFIG = new InjectionToken<NgOidcStoreConfig>('NG_OIDC_STORE_CONFIG');

@NgModule({
  imports: [
    CommonModule,
    StoreModule.forFeature(AUTH_STATE_KEY, authReducer),
    EffectsModule.forFeature([AuthEffects])
  ],
  providers: [
    NgOidcStoreService,
    StorageService,
    SilentRenewalService,
    RenewalSchedulerService
  ]
})
export class NgOidcStoreModule {
  static forRoot(config: NgOidcStoreConfig): ModuleWithProviders<NgOidcStoreModule> {
    return {
      ngModule: NgOidcStoreModule,
      providers: [
        {
          provide: NG_OIDC_STORE_CONFIG,
          useValue: config
        }
      ]
    };
  }

  static forChild(): ModuleWithProviders<NgOidcStoreModule> {
    return {
      ngModule: NgOidcStoreModule,
      providers: []
    };
  }
}