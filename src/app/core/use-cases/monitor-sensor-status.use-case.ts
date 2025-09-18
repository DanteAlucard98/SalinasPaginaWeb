import { Injectable, Inject } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { Sensor, SensorStatus } from '../entities/sensor.entity';
import { Alert, AlertType, AlertSeverity } from '../entities/alert.entity';
import { ISensorRepository } from '../interfaces/sensor-repository.interface';
import { INotificationService } from '../interfaces/notification-service.interface';
import { SENSOR_REPOSITORY_TOKEN, NOTIFICATION_SERVICE_TOKEN } from '../tokens/injection-tokens';

export interface MonitorSensorStatusRequest {
  sensorId: string;
  checkInterval: number; // en milisegundos
  alertThresholds: {
    offlineTimeout: number; // en milisegundos
    warningThreshold: number; // en milisegundos
  };
}

export interface MonitorSensorStatusResponse {
  sensor: Sensor;
  status: SensorStatus;
  alerts: Alert[];
  isMonitoring: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class MonitorSensorStatusUseCase {
  private monitoringSensors = new Map<string, BehaviorSubject<MonitorSensorStatusResponse>>();
  private monitoringIntervals = new Map<string, any>();

  constructor(
    @Inject(SENSOR_REPOSITORY_TOKEN) private sensorRepository: ISensorRepository,
    @Inject(NOTIFICATION_SERVICE_TOKEN) private notificationService: INotificationService
  ) {}

  startMonitoring(request: MonitorSensorStatusRequest): Observable<MonitorSensorStatusResponse> {
    const sensorId = request.sensorId;

    if (this.monitoringSensors.has(sensorId)) {
      return this.monitoringSensors.get(sensorId)!.asObservable();
    }

    const subject = new BehaviorSubject<MonitorSensorStatusResponse>({
      sensor: {} as Sensor,
      status: SensorStatus.OFFLINE,
      alerts: [],
      isMonitoring: false
    });

    this.monitoringSensors.set(sensorId, subject);

    // Obtener datos iniciales del sensor
    this.sensorRepository.getSensorById(sensorId).subscribe({
      next: (sensor) => {
        if (sensor) {
          subject.next({
            sensor,
            status: sensor.status,
            alerts: [],
            isMonitoring: true
          });
        }
      }
    });

    // Configurar monitoreo en tiempo real
    this.sensorRepository.subscribeToSensorStatus(sensorId).subscribe({
      next: (sensor) => {
        const currentResponse = subject.value;
        const newResponse: MonitorSensorStatusResponse = {
          ...currentResponse,
          sensor,
          status: sensor.status
        };

        // Verificar si hay cambios de estado que requieran alertas
        this.checkStatusChanges(currentResponse, newResponse, request);

        subject.next(newResponse);
      }
    });

    // Configurar verificación periódica
    const interval = setInterval(() => {
      this.performStatusCheck(sensorId, request);
    }, request.checkInterval);

    this.monitoringIntervals.set(sensorId, interval);

    return subject.asObservable();
  }

  stopMonitoring(sensorId: string): void {
    const interval = this.monitoringIntervals.get(sensorId);
    if (interval) {
      clearInterval(interval);
      this.monitoringIntervals.delete(sensorId);
    }

    const subject = this.monitoringSensors.get(sensorId);
    if (subject) {
      subject.complete();
      this.monitoringSensors.delete(sensorId);
    }
  }

  private checkStatusChanges(
    previous: MonitorSensorStatusResponse,
    current: MonitorSensorStatusResponse,
    request: MonitorSensorStatusRequest
  ): void {
    if (previous.status !== current.status) {
      this.handleStatusChange(previous, current, request);
    }
  }

  private handleStatusChange(
    previous: MonitorSensorStatusResponse,
    current: MonitorSensorStatusResponse,
    request: MonitorSensorStatusRequest
  ): void {
    const alert: Alert = {
      id: this.generateAlertId(),
      sensorId: current.sensor.id,
      type: this.getAlertTypeForStatus(current.status),
      severity: this.getSeverityForStatus(current.status),
      message: this.generateStatusMessage(previous.status, current.status),
      timestamp: new Date(),
      status: 'active' as any,
      metadata: {
        previousStatus: previous.status,
        currentStatus: current.status,
        sensorStatus: current.status
      }
    };

    // Crear la alerta
    this.sensorRepository.createAlert(alert).subscribe({
      next: (createdAlert) => {
        // Enviar notificación
        this.notificationService.sendAlert(createdAlert).subscribe();
      }
    });
  }

  private performStatusCheck(sensorId: string, request: MonitorSensorStatusRequest): void {
    this.sensorRepository.getSensorById(sensorId).subscribe({
      next: (sensor) => {
        if (sensor) {
          const now = new Date();
          const lastUpdate = new Date(sensor.lastUpdate);
          const timeDiff = now.getTime() - lastUpdate.getTime();

          if (timeDiff > request.alertThresholds.offlineTimeout) {
            this.handleOfflineSensor(sensor, timeDiff);
          }
        }
      }
    });
  }

  private handleOfflineSensor(sensor: Sensor, timeDiff: number): void {
    const alert: Alert = {
      id: this.generateAlertId(),
      sensorId: sensor.id,
      type: AlertType.SENSOR_OFFLINE,
      severity: AlertSeverity.HIGH,
      message: `Sensor ${sensor.name} ha estado offline por ${Math.round(timeDiff / 1000 / 60)} minutos`,
      timestamp: new Date(),
      status: 'active' as any,
      metadata: {
        offlineDuration: timeDiff,
        sensorStatus: sensor.status
      }
    };

    this.sensorRepository.createAlert(alert).subscribe({
      next: (createdAlert) => {
        this.notificationService.sendAlert(createdAlert).subscribe();
      }
    });
  }

  private getAlertTypeForStatus(status: SensorStatus): AlertType {
    switch (status) {
      case SensorStatus.OFFLINE:
        return AlertType.SENSOR_OFFLINE;
      case SensorStatus.WARNING:
        return AlertType.VALUE_THRESHOLD;
      case SensorStatus.ERROR:
        return AlertType.COMMUNICATION_ERROR;
      default:
        return AlertType.VALUE_THRESHOLD;
    }
  }

  private getSeverityForStatus(status: SensorStatus): AlertSeverity {
    switch (status) {
      case SensorStatus.OFFLINE:
        return AlertSeverity.HIGH;
      case SensorStatus.WARNING:
        return AlertSeverity.MEDIUM;
      case SensorStatus.ERROR:
        return AlertSeverity.CRITICAL;
      default:
        return AlertSeverity.LOW;
    }
  }

  private generateStatusMessage(previous: SensorStatus, current: SensorStatus): string {
    return `Sensor cambió de estado de ${previous} a ${current}`;
  }

  private generateAlertId(): string {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
