import {
  ApplicationConfig,
  EnvironmentProviders,
  provideAppInitializer,
  Provider,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import {
  provideHttpClient,
  withXhr,
} from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  getApp,
  initializeApp,
  provideFirebaseApp,
} from '@angular/fire/app';
import {
  initializeAppCheck,
  provideAppCheck,
  ReCaptchaEnterpriseProvider,
} from '@angular/fire/app-check';
import {
  getAnalytics,
  provideAnalytics,
  ScreenTrackingService,
  UserTrackingService,
} from '@angular/fire/analytics';
import {
  browserSessionPersistence,
  connectAuthEmulator,
  initializeAuth,
  provideAuth,
} from '@angular/fire/auth';
import {
  connectFirestoreEmulator,
  getFirestore,
  provideFirestore,
} from '@angular/fire/firestore';
import {
  connectStorageEmulator,
  getStorage,
  provideStorage,
} from '@angular/fire/storage';
import {
  connectFunctionsEmulator,
  getFunctions,
  provideFunctions,
} from '@angular/fire/functions';
import {
  getPerformance,
  providePerformance,
} from '@angular/fire/performance';
import { provideEffects } from '@ngrx/effects';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { environment } from '@portfolio-v2/environment';
import { AppEnvironment } from '@portfolio-v2/environment/model';
import {
  AUTH_TARGET,
  authAppName,
  isolateAuthPersistence,
  resolveAuthTarget,
} from '@portfolio-v2/shared/services';
import {
  stateReducers,
  StateEffects,
} from '@portfolio-v2/state';
import { adminSessionMetaReducers } from './admin-session-storage';
import { appRoutes } from './app.routes';

/** Emulator hosts for this build, when the environment defines them. */
const { emulators }: AppEnvironment = environment;

/** Auth backend this build is allowed to trust. Emulator and live never share a user. */
const sessionTarget = resolveAuthTarget(Boolean(emulators));

/**
 * The Firebase app for this auth backend.
 * Its name is part of the Auth persistence key, so emulator and live users stay apart.
 * @returns The initialized Firebase app.
 */
function firebaseApp(): ReturnType<typeof getApp> {
  return getApp(authAppName(sessionTarget));
}

/**
 * True when this build has a reCAPTCHA Enterprise key for App Check.
 * @returns Whether App Check should start.
 */
function hasAppCheckSiteKey(): boolean {
  return (environment.appCheckSiteKey ?? '').trim().length > 0;
}

/**
 * Lets a local development build attest with a debug token.
 * Production builds use the reCAPTCHA Enterprise provider only.
 */
function enableAppCheckDebugToken(): void {
  const scope = globalThis as typeof globalThis & {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  };
  scope.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

/** Providers that only make sense against the live project. */
const liveOnlyProviders: Array<Provider | EnvironmentProviders> = emulators
  ? []
  : [
    provideAnalytics(() => getAnalytics(firebaseApp())),
    providePerformance(() => getPerformance(firebaseApp())),
    ScreenTrackingService,
    UserTrackingService,
    ...(hasAppCheckSiteKey()
      ? [
        provideAppCheck(() => {
          if (environment.development) {
            enableAppCheckDebugToken();
          }
          return initializeAppCheck(firebaseApp(), {
            provider: new ReCaptchaEnterpriseProvider(environment.appCheckSiteKey ?? ''),
            isTokenAutoRefreshEnabled: true,
          });
        }),
      ]
      : []),
  ];

/** Root providers for routing, Firebase, and the store. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withXhr()),
    provideRouter(appRoutes),
    provideAnimations(),
    provideAppInitializer(() => isolateAuthPersistence(sessionTarget)),
    { provide: AUTH_TARGET, useValue: sessionTarget },
    provideFirebaseApp(() => initializeApp(environment.firebase, authAppName(sessionTarget))),
    provideAuth(() => {
      const auth = initializeAuth(firebaseApp(), {
        persistence: browserSessionPersistence,
      });
      if (emulators) {
        connectAuthEmulator(auth, `http://${emulators.auth.host}:${emulators.auth.port}`, { disableWarnings: true });
      }
      return auth;
    }),
    provideStorage(() => {
      const storage = getStorage(firebaseApp());
      if (emulators) {
        connectStorageEmulator(storage, emulators.storage.host, emulators.storage.port);
      }
      return storage;
    }),
    provideFirestore(() => {
      const firestore = getFirestore(firebaseApp());
      if (emulators) {
        connectFirestoreEmulator(firestore, emulators.firestore.host, emulators.firestore.port);
      }
      return firestore;
    }),
    provideFunctions(() => {
      const functions = getFunctions(firebaseApp(), 'us-central1');
      if (emulators) {
        connectFunctionsEmulator(functions, emulators.functions.host, emulators.functions.port);
      }
      return functions;
    }),
    ...liveOnlyProviders,
    provideStore({ stateBanks: stateReducers }, { metaReducers: adminSessionMetaReducers() }),
    provideStoreDevtools({
      maxAge: 25,
      logOnly: true,
      connectInZone: false,
    }),
    provideEffects([StateEffects]),
  ],
};
