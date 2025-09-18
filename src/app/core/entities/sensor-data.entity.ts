import { SensorType } from './sensor.entity';

export interface SensorData {
  id: string;
  sensorId: string;
  value: number;
  unit: string;
  timestamp: Date;
  quality: DataQuality;
  metadata?: SensorDataMetadata;
}

export enum DataQuality {
  EXCELLENT = 'excellent',
  GOOD = 'good',
  FAIR = 'fair',
  POOR = 'poor',
  UNKNOWN = 'unknown'
}

export interface SensorDataMetadata {
  batteryLevel?: number;
  signalStrength?: number;
  temperature?: number;
  humidity?: number;
  location?: {
    latitude: number;
    longitude: number;
    altitude?: number;
  };
  customFields?: Record<string, any>;
}

export interface SensorDataAggregate {
  sensorId: string;
  type: SensorType;
  period: TimePeriod;
  average: number;
  min: number;
  max: number;
  count: number;
  startTime: Date;
  endTime: Date;
}

export enum TimePeriod {
  MINUTE = 'minute',
  HOUR = 'hour',
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month'
}
