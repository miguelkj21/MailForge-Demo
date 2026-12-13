import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { demoInterceptor } from './app/demo.interceptor';
import { AppComponent } from './app/app.component';
bootstrapApplication(AppComponent, {providers:[provideHttpClient(withInterceptors([demoInterceptor]))]}).catch(console.error);
