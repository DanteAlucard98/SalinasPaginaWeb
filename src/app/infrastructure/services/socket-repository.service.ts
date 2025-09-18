import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { ISensorRepository } from '../../core/interfaces/sensor-repository.interface';
import { Sensor } from '../../core/entities/sensor.entity';
import { SensorData, SensorDataAggregate, DataQuality } from '../../core/entities/sensor-data.entity';
import { Alert } from '../../core/entities/alert.entity';
import { BackendResponse } from '../../core/interfaces/sensor-repository.interface';

@Injectable({
  providedIn: 'root'
})
export class SocketRepositoryService implements ISensorRepository {
  private socket: Socket;
  private url = 'https://sensoressal.duckdns.org'; // URL del servidor de producción

  constructor() {
    this.socket = io(this.url, {
      transports: ['websocket', 'polling']
    });
  }

  // Operaciones de sensores
  getAllSensors(): Observable<Sensor[]> {
    return new Observable(observer => {
      this.socket.emit('get-all-sensors');
      this.socket.on('sensors-data', (data: Sensor[]) => {
        observer.next(data);
      });
    });
  }

  getSensorById(id: string): Observable<Sensor | null> {
    return new Observable(observer => {
      this.socket.emit('get-sensor', { id });
      this.socket.on('sensor-data', (data: Sensor) => {
        observer.next(data);
      });
    });
  }

  createSensor(sensor: Omit<Sensor, 'id'>): Observable<Sensor> {
    return new Observable(observer => {
      this.socket.emit('create-sensor', sensor);
      this.socket.on('sensor-created', (data: Sensor) => {
        observer.next(data);
      });
    });
  }

  updateSensor(id: string, sensor: Partial<Sensor>): Observable<Sensor> {
    return new Observable(observer => {
      this.socket.emit('update-sensor', { id, sensor });
      this.socket.on('sensor-updated', (data: Sensor) => {
        observer.next(data);
      });
    });
  }

  deleteSensor(id: string): Observable<boolean> {
    return new Observable(observer => {
      this.socket.emit('delete-sensor', { id });
      this.socket.on('sensor-deleted', (success: boolean) => {
        observer.next(success);
      });
    });
  }

  // Operaciones de datos de sensores
  getSensorData(sensorId: string, limit?: number): Observable<BackendResponse> {
    return new Observable(observer => {
      // Usar fetch para obtener datos del endpoint HTTP
      const url = `https://sensoressal.duckdns.org/api/readings/device/${sensorId}`;

      fetch(url)
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          return response.json();
        })
        .then(data => {
          // El backend devuelve {ok: true, items: [...]}
          observer.next(data);
          observer.complete();
        })
        .catch(error => {
          console.error('HTTP request error:', error);
          observer.error(error);
        });
    });
  }

  getSensorDataByTimeRange(
    sensorId: string,
    startTime: Date,
    endTime: Date
  ): Observable<SensorData[]> {
    return new Observable(observer => {
      this.socket.emit('get-sensor-data-range', {
        sensorId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString()
      });
      this.socket.on('sensor-data-range-response', (data: SensorData[]) => {
        observer.next(data);
      });
    });
  }

  getLatestSensorData(sensorId: string): Observable<SensorData | null> {
    return new Observable(observer => {
      this.socket.emit('get-latest-sensor-data', { sensorId });
      this.socket.on('latest-sensor-data-response', (data: SensorData | null) => {
        observer.next(data);
      });
    });
  }

  addSensorData(data: Omit<SensorData, 'id'>): Observable<SensorData> {
    return new Observable(observer => {
      this.socket.emit('add-sensor-data', data);
      this.socket.on('sensor-data-added', (response: SensorData) => {
        observer.next(response);
      });
    });
  }

  // Operaciones de agregación
  getSensorDataAggregate(
    sensorId: string,
    period: string,
    startTime: Date,
    endTime: Date
  ): Observable<SensorDataAggregate[]> {
    return new Observable(observer => {
      this.socket.emit('get-sensor-data-aggregate', {
        sensorId,
        period,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString()
      });
      this.socket.on('sensor-data-aggregate-response', (data: SensorDataAggregate[]) => {
        observer.next(data);
      });
    });
  }

  // Operaciones de alertas
  getActiveAlerts(): Observable<Alert[]> {
    return new Observable(observer => {
      this.socket.emit('get-active-alerts');
      this.socket.on('active-alerts-response', (data: Alert[]) => {
        observer.next(data);
      });
    });
  }

  getAlertsBySensor(sensorId: string): Observable<Alert[]> {
    return new Observable(observer => {
      this.socket.emit('get-alerts-by-sensor', { sensorId });
      this.socket.on('alerts-by-sensor-response', (data: Alert[]) => {
        observer.next(data);
      });
    });
  }

  createAlert(alert: Omit<Alert, 'id'>): Observable<Alert> {
    return new Observable(observer => {
      this.socket.emit('create-alert', alert);
      this.socket.on('alert-created', (data: Alert) => {
        observer.next(data);
      });
    });
  }

  updateAlertStatus(id: string, status: string): Observable<Alert> {
    return new Observable(observer => {
      this.socket.emit('update-alert-status', { id, status });
      this.socket.on('alert-status-updated', (data: Alert) => {
        observer.next(data);
      });
    });
  }

  // Operaciones de suscripción en tiempo real
  subscribeToSensorData(sensorId: string): Observable<SensorData> {
    return new Observable(observer => {
      // Suscribirse a datos en tiempo real
      this.socket.emit('subscribe-sensor-data', { sensorId });

      // Escuchar datos en tiempo real
      this.socket.on(`sensor-data-${sensorId}`, (data: SensorData) => {
        observer.next(data);
      });

      // Escuchar datos generales del simulador
      this.socket.on('sensor-reading', (data: any) => {
        if (data.deviceId === sensorId) {
          // Convertir formato del simulador a SensorData
          const sensorData: SensorData = {
            id: data._id || `real_${sensorId}_${Date.now()}`,
            sensorId: data.deviceId,
            value: data.value,
            unit: this.getUnitForSensor(sensorId),
            timestamp: new Date(data.createdAt),
            quality: DataQuality.GOOD,
            metadata: {
              batteryLevel: 85 + Math.random() * 10,
              signalStrength: 90 + Math.random() * 10
            }
          };
          observer.next(sensorData);
        }
      });
    });
  }

  private getUnitForSensor(sensorId: string): string {
    return sensorId === 'sensor-temp-001' ? '°C' : '%';
  }

  subscribeToSensorStatus(sensorId: string): Observable<Sensor> {
    return new Observable(observer => {
      this.socket.emit('subscribe-sensor-status', { sensorId });
      this.socket.on(`sensor-status-${sensorId}`, (data: Sensor) => {
        observer.next(data);
      });
    });
  }

  subscribeToAlerts(): Observable<Alert> {
    return new Observable(observer => {
      this.socket.on('new-alert', (data: Alert) => {
        observer.next(data);
      });
    });
  }

  // Métodos de conexión
  connect(): void {
    this.socket.connect();
  }

  disconnect(): void {
    this.socket.disconnect();
  }

  get isConnected(): boolean {
    return this.socket.connected;
  }

  onConnect(): Observable<void> {
    return new Observable(observer => {
      this.socket.on('connect', () => {
        observer.next();
      });
    });
  }

  onDisconnect(): Observable<void> {
    return new Observable(observer => {
      this.socket.on('disconnect', () => {
        observer.next();
      });
    });
  }
}
