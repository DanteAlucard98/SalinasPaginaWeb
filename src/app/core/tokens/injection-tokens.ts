import { InjectionToken } from '@angular/core';
import { ISensorRepository } from '../interfaces/sensor-repository.interface';
import { IChartService } from '../interfaces/chart-service.interface';
import { INotificationService } from '../interfaces/notification-service.interface';

export const SENSOR_REPOSITORY_TOKEN = new InjectionToken<ISensorRepository>('ISensorRepository');
export const CHART_SERVICE_TOKEN = new InjectionToken<IChartService>('IChartService');
export const NOTIFICATION_SERVICE_TOKEN = new InjectionToken<INotificationService>('INotificationService');
