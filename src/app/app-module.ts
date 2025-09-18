import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatListModule } from '@angular/material/list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule } from '@angular/material/snack-bar';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { DependencyInjectionModule } from './core/di/dependency-injection.module';
import { SensorDashboardComponent } from './presentation/components/sensor-dashboard/sensor-dashboard.component';
import { SensorLineChartComponent } from './presentation/components/sensor-line-chart/sensor-line-chart.component';
import { SensorApplicationService } from './application/services/sensor-application.service';

@NgModule({
  declarations: [
    App,
    SensorDashboardComponent,
    SensorLineChartComponent
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    DependencyInjectionModule,
    MatToolbarModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatGridListModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatListModule
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    SensorApplicationService
  ],
  bootstrap: [App]
})
export class AppModule { }
