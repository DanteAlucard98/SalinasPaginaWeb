import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { Sensor, SensorStatus } from '../../core/entities/sensor.entity';
import { SensorData, DataQuality } from '../../core/entities/sensor-data.entity';
import { Alert } from '../../core/entities/alert.entity';
import { GetSensorDataUseCase, GetSensorDataRequest, GetSensorDataResponse } from '../../core/use-cases/get-sensor-data.use-case';
import { MonitorSensorStatusUseCase, MonitorSensorStatusRequest, MonitorSensorStatusResponse } from '../../core/use-cases/monitor-sensor-status.use-case';
import { GenerateChartUseCase, GenerateChartRequest, GenerateChartResponse } from '../../core/use-cases/generate-chart.use-case';

@Injectable({
  providedIn: 'root'
})
export class SensorApplicationService {
  private sensorsSubject = new BehaviorSubject<Sensor[]>([]);
  private alertsSubject = new BehaviorSubject<Alert[]>([]);
  private monitoringStatusSubject = new BehaviorSubject<Map<string, boolean>>(new Map());

  public sensors$ = this.sensorsSubject.asObservable();
  public alerts$ = this.alertsSubject.asObservable();
  public monitoringStatus$ = this.monitoringStatusSubject.asObservable();

  constructor(
    private getSensorDataUseCase: GetSensorDataUseCase,
    private monitorSensorStatusUseCase: MonitorSensorStatusUseCase,
    private generateChartUseCase: GenerateChartUseCase
  ) {}

  // Gestión de sensores
  getAllSensors(): Observable<Sensor[]> {
    return this.sensors$;
  }

  getSensorById(id: string): Observable<Sensor | undefined> {
    return new Observable(observer => {
      this.sensors$.subscribe(sensors => {
        const sensor = sensors.find(s => s.id === id);
        observer.next(sensor);
      });
    });
  }

  updateSensorStatus(sensorId: string, status: SensorStatus): void {
    const currentSensors = this.sensorsSubject.value;
    const sensorIndex = currentSensors.findIndex(s => s.id === sensorId);

    if (sensorIndex !== -1) {
      currentSensors[sensorIndex] = {
        ...currentSensors[sensorIndex],
        status,
        lastUpdate: new Date()
      };
      this.sensorsSubject.next([...currentSensors]);
    }
  }

  // Gestión de datos de sensores
  getSensorData(request: GetSensorDataRequest): Observable<GetSensorDataResponse> {
    return this.getSensorDataUseCase.execute(request);
  }

  getLatestSensorData(sensorId: string): Observable<SensorData | undefined> {
    return new Observable(observer => {
      this.getSensorData({ sensorId, limit: 1 }).subscribe({
        next: (response) => {
          observer.next(response.data?.[0]);
          observer.complete();
        },
        error: (error) => observer.error(error)
      });
    });
  }

  // Monitoreo de sensores
  startMonitoringSensor(request: MonitorSensorStatusRequest): Observable<MonitorSensorStatusResponse> {
    const monitoringStatus = this.monitoringStatusSubject.value;
    monitoringStatus.set(request.sensorId, true);
    this.monitoringStatusSubject.next(new Map(monitoringStatus));

    return this.monitorSensorStatusUseCase.startMonitoring(request);
  }

  stopMonitoringSensor(sensorId: string): void {
    this.monitorSensorStatusUseCase.stopMonitoring(sensorId);

    const monitoringStatus = this.monitoringStatusSubject.value;
    monitoringStatus.set(sensorId, false);
    this.monitoringStatusSubject.next(new Map(monitoringStatus));
  }

  isMonitoringSensor(sensorId: string): Observable<boolean> {
    return new Observable(observer => {
      this.monitoringStatus$.subscribe(statusMap => {
        observer.next(statusMap.get(sensorId) || false);
      });
    });
  }

  // Gestión de alertas
  getActiveAlerts(): Observable<Alert[]> {
    return this.alerts$;
  }

  getAlertsBySensor(sensorId: string): Observable<Alert[]> {
    return new Observable(observer => {
      this.alerts$.subscribe(alerts => {
        const sensorAlerts = alerts.filter(alert => alert.sensorId === sensorId);
        observer.next(sensorAlerts);
      });
    });
  }

  acknowledgeAlert(alertId: string, userId: string): void {
    const currentAlerts = this.alertsSubject.value;
    const alertIndex = currentAlerts.findIndex(a => a.id === alertId);

    if (alertIndex !== -1) {
      currentAlerts[alertIndex] = {
        ...currentAlerts[alertIndex],
        status: 'acknowledged' as any,
        acknowledgedBy: userId,
        acknowledgedAt: new Date()
      };
      this.alertsSubject.next([...currentAlerts]);
    }
  }

  resolveAlert(alertId: string): void {
    const currentAlerts = this.alertsSubject.value;
    const alertIndex = currentAlerts.findIndex(a => a.id === alertId);

    if (alertIndex !== -1) {
      currentAlerts[alertIndex] = {
        ...currentAlerts[alertIndex],
        status: 'resolved' as any,
        resolvedAt: new Date()
      };
      this.alertsSubject.next([...currentAlerts]);
    }
  }

  // Generación de gráficos
  generateChart(request: GenerateChartRequest): Observable<GenerateChartResponse> {
    return this.generateChartUseCase.execute(request);
  }

  // Métodos de utilidad
  getSensorsByStatus(status: SensorStatus): Observable<Sensor[]> {
    return new Observable(observer => {
      this.sensors$.subscribe(sensors => {
        const filteredSensors = sensors.filter(s => s.status === status);
        observer.next(filteredSensors);
      });
    });
  }

  getSensorsByType(type: string): Observable<Sensor[]> {
    return new Observable(observer => {
      this.sensors$.subscribe(sensors => {
        const filteredSensors = sensors.filter(s => s.type === type);
        observer.next(filteredSensors);
      });
    });
  }

  getSensorStatistics(): Observable<{
    total: number;
    online: number;
    offline: number;
    warning: number;
    error: number;
  }> {
    return new Observable(observer => {
      this.sensors$.subscribe(sensors => {
        const stats = {
          total: sensors.length,
          online: sensors.filter(s => s.status === SensorStatus.ONLINE).length,
          offline: sensors.filter(s => s.status === SensorStatus.OFFLINE).length,
          warning: sensors.filter(s => s.status === SensorStatus.WARNING).length,
          error: sensors.filter(s => s.status === SensorStatus.ERROR).length
        };
        observer.next(stats);
      });
    });
  }

  // Métodos para inicializar datos reales desde la base de datos
  initializeMockData(): void {
    console.log('Inicializando datos de sensores...');

    // Cargar datos de fallback primero para mostrar algo inmediatamente
    this.loadFallbackSensors();
  }

  private loadSensorsFromDatabase(): void {
    console.log('Intentando cargar sensores desde la base de datos...');

    // Obtener sensores desde la base de datos
    this.getAllSensors().subscribe({
      next: (sensors) => {
        console.log('Sensores cargados desde BD:', sensors);
        this.sensorsSubject.next(sensors);
      },
      error: (error) => {
        console.error('Error cargando sensores:', error);
        console.log('Usando datos de fallback...');
        // Fallback a datos mock si hay error
        this.loadFallbackSensors();
      }
    });
  }

  private loadFallbackSensors(): void {
    console.log('Cargando datos de fallback...');

    const fallbackSensors: Sensor[] = [
      {
        id: 'sensor-temp-001',
        name: 'Sensor de Temperatura - Sala 1',
        type: 'temperature' as any,
        location: 'Sala de Servidores',
        status: SensorStatus.ONLINE,
        lastUpdate: new Date(),
        configuration: {
          minValue: -10,
          maxValue: 50,
          unit: '°C',
          updateInterval: 30000,
          alertThresholds: []
        }
      },
      {
        id: 'sensor-hum-001',
        name: 'Sensor de Humedad - Sala 2',
        type: 'humidity' as any,
        location: 'Oficina Principal',
        status: SensorStatus.ONLINE,
        lastUpdate: new Date(),
        configuration: {
          minValue: 0,
          maxValue: 100,
          unit: '%',
          updateInterval: 30000,
          alertThresholds: []
        }
      }
    ];

    console.log('Datos de fallback cargados:', fallbackSensors);
    this.sensorsSubject.next(fallbackSensors);
  }


  private mapDatabaseDataToSensorData(dbData: any[], sensorId: string): SensorData[] {
    console.log(`🔄 Mapeando datos de BD en servicio para ${sensorId}:`, dbData);

    if (!Array.isArray(dbData)) {
      console.warn(`⚠️ Los datos no son un array en servicio para ${sensorId}:`, dbData);
      return [];
    }

    return dbData.map((item, index) => {
      const mappedItem = {
        id: item._id || `db_${sensorId}_${index}`,
        sensorId: item.deviceId || sensorId,
        value: item.value,
        unit: this.getUnitForSensor(sensorId),
        timestamp: new Date(item.createdAt), // Usar createdAt de la BD
        quality: DataQuality.GOOD,
        metadata: {
          batteryLevel: 85 + Math.random() * 10,
          signalStrength: 90 + Math.random() * 10
        }
      };
      console.log(`📊 Item mapeado en servicio ${index}:`, mappedItem);
      return mappedItem;
    });
  }

  private getUnitForSensor(sensorId: string): string {
    return sensorId === 'sensor-temp-001' ? '°C' : '%';
  }

  private updateSensorDataSubject(sensorId: string, data: SensorData[]): void {
    // Aquí podrías actualizar un BehaviorSubject específico para cada sensor
    console.log(`Actualizando datos para ${sensorId}:`, data.length, 'puntos');
  }

  private updateSensorData(sensorId: string, newData: SensorData): void {
    // Actualizar el estado del sensor cuando lleguen nuevos datos
    this.updateSensorStatus(sensorId, SensorStatus.ONLINE);
  }

  // Método para suscribirse a datos en tiempo real
  subscribeToRealTimeData(sensorId: string): Observable<SensorData> {
    // Crear un observable que escuche eventos de Socket.IO
    return new Observable<SensorData>(observer => {
      // Importar Socket.IO dinámicamente
      import('socket.io-client').then(({ io }) => {
        const socket = io('https://sensoressal.duckdns.org');

        // Escuchar datos en tiempo real del simulador
        socket.on('sensor-reading', (data: any) => {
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

        // Manejar errores de conexión
        socket.on('connect_error', (error) => {
          console.error('Socket.IO connection error:', error);
          observer.error(error);
        });

        // Limpiar conexión cuando se desuscriba
        return () => {
          socket.disconnect();
        };
      }).catch(error => {
        console.error('Error importing Socket.IO:', error);
        observer.error(error);
      });
    });
  }
}
