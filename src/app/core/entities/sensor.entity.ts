export interface Sensor {
  id: string;
  name: string;
  type: SensorType;
  location: string;
  status: SensorStatus;
  lastUpdate: Date;
  configuration: SensorConfiguration;
}

export enum SensorType {
  TEMPERATURE = 'temperature',
  HUMIDITY = 'humidity',
  PRESSURE = 'pressure',
  LIGHT = 'light',
  MOTION = 'motion',
  SOUND = 'sound'
}

export enum SensorStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  WARNING = 'warning',
  ERROR = 'error'
}

export interface SensorConfiguration {
  minValue: number;
  maxValue: number;
  unit: string;
  updateInterval: number; // en milisegundos
  alertThresholds: AlertThreshold[];
}

export interface AlertThreshold {
  type: 'min' | 'max' | 'change';
  value: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
}
