import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

// Start the app. If startup fails, the browser reports the error in the console.
await bootstrapApplication(App, appConfig);
