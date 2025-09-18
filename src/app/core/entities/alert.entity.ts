import { SensorStatus } from './sensor.entity';

export interface Alert {
  id: string;
  sensorId: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  timestamp: Date;
  status: AlertStatus;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
  metadata?: AlertMetadata;
}

export enum AlertType {
  SENSOR_OFFLINE = 'sensor_offline',
  VALUE_THRESHOLD = 'value_threshold',
  DATA_QUALITY = 'data_quality',
  COMMUNICATION_ERROR = 'communication_error',
  BATTERY_LOW = 'battery_low',
  MAINTENANCE_REQUIRED = 'maintenance_required'
}

export enum AlertSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum AlertStatus {
  ACTIVE = 'active',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
  SUPPRESSED = 'suppressed'
}

export interface AlertMetadata {
  thresholdValue?: number;
  actualValue?: number;
  previousValue?: number;
  duration?: number; // en milisegundos
  sensorStatus?: SensorStatus;
  previousStatus?: SensorStatus;
  currentStatus?: SensorStatus;
  offlineDuration?: number;
  customData?: Record<string, any>;
}

export interface AlertRule {
  id: string;
  name: string;
  sensorId: string;
  type: AlertType;
  conditions: AlertCondition[];
  severity: AlertSeverity;
  enabled: boolean;
  cooldownPeriod: number; // en milisegundos
  notificationChannels: NotificationChannel[];
}

export interface AlertCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains' | 'regex';
  value: any;
  duration?: number; // tiempo que debe cumplirse la condición
}

export enum NotificationChannel {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
  WEBHOOK = 'webhook',
  DASHBOARD = 'dashboard'
}
