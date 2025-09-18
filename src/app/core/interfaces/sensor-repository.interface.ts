import { Observable } from 'rxjs';
import { Sensor } from '../entities/sensor.entity';
import { SensorData, SensorDataAggregate } from '../entities/sensor-data.entity';
import { Alert } from '../entities/alert.entity';

export interface BackendResponse {
  ok: boolean;
  items: any[];
}

export interface ISensorRepository {
  // Operaciones de sensores
  getAllSensors(): Observable<Sensor[]>;
  getSensorById(id: string): Observable<Sensor | null>;
  createSensor(sensor: Omit<Sensor, 'id'>): Observable<Sensor>;
  updateSensor(id: string, sensor: Partial<Sensor>): Observable<Sensor>;
  deleteSensor(id: string): Observable<boolean>;

  // Operaciones de datos de sensores
  getSensorData(sensorId: string, limit?: number): Observable<BackendResponse>;
  getSensorDataByTimeRange(
    sensorId: string,
    startTime: Date,
    endTime: Date
  ): Observable<SensorData[]>;
  getLatestSensorData(sensorId: string): Observable<SensorData | null>;
  addSensorData(data: Omit<SensorData, 'id'>): Observable<SensorData>;

  // Operaciones de agregación
  getSensorDataAggregate(
    sensorId: string,
    period: string,
    startTime: Date,
    endTime: Date
  ): Observable<SensorDataAggregate[]>;

  // Operaciones de alertas
  getActiveAlerts(): Observable<Alert[]>;
  getAlertsBySensor(sensorId: string): Observable<Alert[]>;
  createAlert(alert: Omit<Alert, 'id'>): Observable<Alert>;
  updateAlertStatus(id: string, status: string): Observable<Alert>;

  // Operaciones de suscripción en tiempo real
  subscribeToSensorData(sensorId: string): Observable<SensorData>;
  subscribeToSensorStatus(sensorId: string): Observable<Sensor>;
  subscribeToAlerts(): Observable<Alert>;
}
