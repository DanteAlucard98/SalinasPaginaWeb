import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatListModule } from '@angular/material/list';
import { Observable, Subscription, BehaviorSubject } from 'rxjs';
import { Sensor, SensorStatus } from '../../../core/entities/sensor.entity';
import { SensorData, DataQuality } from '../../../core/entities/sensor-data.entity';
import { Alert } from '../../../core/entities/alert.entity';
import { SensorApplicationService } from '../../../application/services/sensor-application.service';
import { SensorLineChartComponent } from '../sensor-line-chart/sensor-line-chart.component';

@Component({
  selector: 'app-sensor-dashboard',
  standalone: false,
  templateUrl: './sensor-dashboard.component.html',
  styleUrls: ['./sensor-dashboard.component.css']
})
export class SensorDashboardComponent implements OnInit, OnDestroy {
  sensors$: Observable<Sensor[]>;
  alerts$: Observable<Alert[]>;
  sensorStatistics$: Observable<any>;

  // Datos específicos para cada sensor
  tempSensorData$ = new BehaviorSubject<SensorData[]>([]);
  humSensorData$ = new BehaviorSubject<SensorData[]>([]);

  // Control de actualizaciones automáticas
  private updateInterval: any;
  private readonly UPDATE_INTERVAL_MS = 30000; // 30 segundos
  lastUpdateTime = new Date();

  private subscriptions: Subscription[] = [];

  constructor(private sensorApplicationService: SensorApplicationService) {
    // Inicializar con datos vacíos para evitar errores
    this.sensors$ = this.sensorApplicationService.getAllSensors();
    this.alerts$ = this.sensorApplicationService.getActiveAlerts();
    this.sensorStatistics$ = this.sensorApplicationService.getSensorStatistics();
  }

  ngOnInit(): void {
    // Inicializar datos de prueba
    this.sensorApplicationService.initializeMockData();

    // Cargar datos de sensores
    this.loadSensorData();

    // Iniciar actualizaciones automáticas
    this.startAutoUpdates();
  }

  private loadSensorData(): void {
    // Cargar datos de temperatura
    this.loadDataForSensor('sensor-temp-001', this.tempSensorData$);

    // Cargar datos de humedad
    this.loadDataForSensor('sensor-hum-001', this.humSensorData$);
  }

  private loadDataForSensor(sensorId: string, dataSubject: BehaviorSubject<SensorData[]>): void {
    // Cargar datos reales de la base de datos (últimos 15 minutos)
    this.sensorApplicationService.getSensorData({
      sensorId: sensorId,
      limit: 90 // 15 minutos = 90 puntos cada 10 segundos
    }).subscribe({
      next: (response) => {
        // El backend devuelve {ok: true, items: [...]}
        if (response.ok && response.items && Array.isArray(response.items) && response.items.length > 0) {
          // Mapear datos de la BD usando timestamps reales
          const mappedData = this.mapDatabaseDataToSensorData(response.items, sensorId);
          dataSubject.next(mappedData);
        } else {
          dataSubject.next([]);
        }
      },
      error: (error: any) => {
        console.error('Error loading sensor data:', error);
        dataSubject.next([]);
      }
    });

    // Suscribirse a datos en tiempo real via Socket.IO
    this.sensorApplicationService.subscribeToRealTimeData(sensorId).subscribe({
      next: (newData) => {
        // Agregar nuevo dato y mantener solo los últimos 90 puntos (15 minutos)
        const currentData = dataSubject.value;
        const updatedData = [...currentData, newData].slice(-90);
        dataSubject.next(updatedData);
      },
      error: (error: any) => {
        console.error('Error in real-time data:', error);
      }
    });
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    this.stopAutoUpdates();
  }

  private startAutoUpdates(): void {
    console.log(`🔄 Iniciando actualizaciones automáticas cada ${this.UPDATE_INTERVAL_MS / 1000} segundos`);

    this.updateInterval = setInterval(() => {
      console.log('⏰ Actualizando datos automáticamente...');
      this.lastUpdateTime = new Date();
      this.loadSensorData();
    }, this.UPDATE_INTERVAL_MS);
  }

  private stopAutoUpdates(): void {
    if (this.updateInterval) {
      console.log('⏹️ Deteniendo actualizaciones automáticas');
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  private simulateDataUpdate(): void {
    // Simular cambio de estado de sensores
    const sensorIds = ['sensor-temp-001', 'sensor-hum-001'];
    const randomSensorId = sensorIds[Math.floor(Math.random() * sensorIds.length)];
    const randomStatus = Object.values(SensorStatus)[Math.floor(Math.random() * Object.values(SensorStatus).length)];

    this.sensorApplicationService.updateSensorStatus(randomSensorId, randomStatus);
  }

  getStatusColor(status: SensorStatus): string {
    switch (status) {
      case SensorStatus.ONLINE:
        return 'primary';
      case SensorStatus.WARNING:
        return 'warn';
      case SensorStatus.OFFLINE:
        return 'accent';
      case SensorStatus.ERROR:
        return 'warn';
      default:
        return 'primary';
    }
  }

  getStatusIcon(status: SensorStatus): string {
    switch (status) {
      case SensorStatus.ONLINE:
        return 'check_circle';
      case SensorStatus.WARNING:
        return 'warning';
      case SensorStatus.OFFLINE:
        return 'error';
      case SensorStatus.ERROR:
        return 'error';
      default:
        return 'help';
    }
  }

  startMonitoring(sensorId: string): void {
    this.sensorApplicationService.startMonitoringSensor({
      sensorId,
      checkInterval: 10000,
      alertThresholds: {
        offlineTimeout: 60000,
        warningThreshold: 30000
      }
    }).subscribe();
  }

  stopMonitoring(sensorId: string): void {
    this.sensorApplicationService.stopMonitoringSensor(sensorId);
  }

  getSensorDataForChart(sensorId: string): Observable<SensorData[]> {
    if (sensorId === 'sensor-temp-001') {
      return this.tempSensorData$.asObservable();
    } else if (sensorId === 'sensor-hum-001') {
      return this.humSensorData$.asObservable();
    }
    return new BehaviorSubject<SensorData[]>([]).asObservable();
  }

  private mapDatabaseDataToSensorData(dbData: any[], sensorId: string): SensorData[] {
    if (!Array.isArray(dbData)) {
      return [];
    }

    return dbData.map((item, index) => {
      return {
        id: item.id || `db_${sensorId}_${index}`,
        sensorId: item.deviceId || sensorId,
        value: item.value,
        unit: this.getUnitForSensor(sensorId),
        timestamp: new Date(item.createdAt),
        quality: DataQuality.GOOD,
        metadata: {
          batteryLevel: 85 + Math.random() * 10,
          signalStrength: 90 + Math.random() * 10
        }
      };
    });
  }

  private getUnitForSensor(sensorId: string): string {
    return sensorId === 'sensor-temp-001' ? '°C' : '%';
  }


  private getBaseValueForSensorType(type: string): number {
    switch (type) {
      case 'temperature':
        return 20; // 20°C base
      case 'humidity':
        return 50; // 50% base
      case 'pressure':
        return 1013; // 1013 hPa base
      case 'light':
        return 500; // 500 lux base
      default:
        return 25;
    }
  }

  private getRandomQuality(): DataQuality {
    const qualities = [DataQuality.EXCELLENT, DataQuality.GOOD, DataQuality.FAIR, DataQuality.POOR];
    return qualities[Math.floor(Math.random() * qualities.length)];
  }
}
