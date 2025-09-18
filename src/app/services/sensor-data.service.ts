import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SocketService } from './socket.service';

export interface SensorData {
  id: string;
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  status: 'online' | 'offline' | 'warning';
}

@Injectable({
  providedIn: 'root'
})
export class SensorDataService {
  private sensorDataSubject = new BehaviorSubject<SensorData[]>([]);
  public sensorData$ = this.sensorDataSubject.asObservable();

  constructor(private socketService: SocketService) {
    this.initializeSocketListeners();
  }

  private initializeSocketListeners(): void {
    // Escuchar datos de sensores en tiempo real
    this.socketService.listen('sensor-data').subscribe((data: SensorData[]) => {
      this.updateSensorData(data);
    });

    // Escuchar actualizaciones individuales de sensores
    this.socketService.listen('sensor-update').subscribe((data: SensorData) => {
      this.updateSingleSensor(data);
    });

    // Escuchar cambios de estado de sensores
    this.socketService.listen('sensor-status').subscribe((data: { id: string, status: string }) => {
      this.updateSensorStatus(data.id, data.status as 'online' | 'offline' | 'warning');
    });
  }

  private updateSensorData(data: SensorData[]): void {
    this.sensorDataSubject.next(data);
  }

  private updateSingleSensor(sensorData: SensorData): void {
    const currentData = this.sensorDataSubject.value;
    const index = currentData.findIndex(sensor => sensor.id === sensorData.id);

    if (index !== -1) {
      currentData[index] = sensorData;
    } else {
      currentData.push(sensorData);
    }

    this.sensorDataSubject.next([...currentData]);
  }

  private updateSensorStatus(sensorId: string, status: 'online' | 'offline' | 'warning'): void {
    const currentData = this.sensorDataSubject.value;
    const sensor = currentData.find(s => s.id === sensorId);

    if (sensor) {
      sensor.status = status;
      this.sensorDataSubject.next([...currentData]);
    }
  }

  // Obtener datos de un sensor específico
  getSensorData(sensorId: string): Observable<SensorData | undefined> {
    return new Observable((subscriber) => {
      this.sensorData$.subscribe(data => {
        const sensor = data.find(s => s.id === sensorId);
        subscriber.next(sensor);
      });
    });
  }

  // Obtener todos los datos de sensores
  getAllSensorData(): Observable<SensorData[]> {
    return this.sensorData$;
  }

  // Enviar comando al servidor
  sendCommand(command: string, data?: any): void {
    this.socketService.emit('sensor-command', { command, data });
  }

  // Obtener historial de datos de un sensor
  getSensorHistory(sensorId: string, timeRange: string): void {
    this.socketService.emit('get-sensor-history', { sensorId, timeRange });
  }
}
