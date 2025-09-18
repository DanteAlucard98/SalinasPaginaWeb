import { Observable } from 'rxjs';
import { Alert } from '../entities/alert.entity';

export interface INotificationService {
  // Enviar notificaciones
  sendAlert(alert: Alert): Observable<boolean>;
  sendBulkAlerts(alerts: Alert[]): Observable<boolean>;

  // Configuración de canales
  addNotificationChannel(channel: NotificationChannel): Observable<boolean>;
  removeNotificationChannel(channel: NotificationChannel): Observable<boolean>;
  getAvailableChannels(): Observable<NotificationChannel[]>;

  // Gestión de suscripciones
  subscribeToNotifications(): Observable<NotificationMessage>;
  unsubscribeFromNotifications(): void;

  // Configuración de usuario
  updateUserPreferences(preferences: NotificationPreferences): Observable<boolean>;
  getUserPreferences(): Observable<NotificationPreferences>;
}

export interface NotificationChannel {
  id: string;
  type: NotificationType;
  name: string;
  enabled: boolean;
  configuration: NotificationChannelConfig;
}

export enum NotificationType {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
  WEBHOOK = 'webhook',
  DASHBOARD = 'dashboard',
  SLACK = 'slack',
  TEAMS = 'teams'
}

export interface NotificationChannelConfig {
  endpoint?: string;
  apiKey?: string;
  template?: string;
  frequency?: number; // en milisegundos
  retryAttempts?: number;
  customSettings?: Record<string, any>;
}

export interface NotificationMessage {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: Date;
  priority: NotificationPriority;
  metadata?: Record<string, any>;
}

export enum NotificationPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent'
}

export interface NotificationPreferences {
  userId: string;
  channels: NotificationChannel[];
  alertTypes: string[];
  quietHours: {
    enabled: boolean;
    startTime: string;
    endTime: string;
    timezone: string;
  };
  frequency: {
    maxPerHour: number;
    maxPerDay: number;
  };
}
