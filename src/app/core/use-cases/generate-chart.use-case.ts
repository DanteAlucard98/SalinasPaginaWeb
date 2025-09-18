import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SensorData } from '../entities/sensor-data.entity';
import { IChartService, ChartType, ChartTheme } from '../interfaces/chart-service.interface';
import { ISensorRepository } from '../interfaces/sensor-repository.interface';
import { SENSOR_REPOSITORY_TOKEN, CHART_SERVICE_TOKEN } from '../tokens/injection-tokens';

export interface GenerateChartRequest {
  sensorId: string;
  chartType: ChartType;
  timeRange: {
    start: Date;
    end: Date;
  };
  options?: {
    theme?: ChartTheme;
    showGrid?: boolean;
    showLegend?: boolean;
    animationDuration?: number;
  };
}

export interface GenerateChartResponse {
  chartId: string;
  chartType: ChartType;
  dataPoints: number;
  timeRange: {
    start: Date;
    end: Date;
  };
  configuration: any; // Chart.js configuration
}

@Injectable({
  providedIn: 'root'
})
export class GenerateChartUseCase {
  constructor(
    @Inject(CHART_SERVICE_TOKEN) private chartService: IChartService,
    @Inject(SENSOR_REPOSITORY_TOKEN) private sensorRepository: ISensorRepository
  ) {}

  execute(request: GenerateChartRequest): Observable<GenerateChartResponse> {
    return new Observable(observer => {
      // Obtener datos del sensor
      this.sensorRepository.getSensorDataByTimeRange(
        request.sensorId,
        request.timeRange.start,
        request.timeRange.end
      ).subscribe({
        next: (sensorData) => {
          // Procesar datos para el gráfico
          const processedData = this.processDataForChart(sensorData, request.chartType);

          // Generar configuración del gráfico
          const configuration = this.generateChartConfiguration(
            processedData,
            request.chartType,
            request.options
          );

          const response: GenerateChartResponse = {
            chartId: this.generateChartId(request.sensorId, request.chartType),
            chartType: request.chartType,
            dataPoints: sensorData.length,
            timeRange: request.timeRange,
            configuration
          };

          observer.next(response);
          observer.complete();
        },
        error: (error) => observer.error(error)
      });
    });
  }

  private processDataForChart(data: SensorData[], chartType: ChartType): any {
    switch (chartType) {
      case ChartType.LINE:
        return this.processLineChartData(data);
      case ChartType.BAR:
        return this.processBarChartData(data);
      case ChartType.DOUGHNUT:
        return this.processDoughnutChartData(data);
      default:
        return this.processLineChartData(data);
    }
  }

  private processLineChartData(data: SensorData[]): any {
    return {
      labels: data.map(d => d.timestamp.toLocaleTimeString()),
      datasets: [{
        label: 'Valor del Sensor',
        data: data.map(d => d.value),
        borderColor: '#1976d2',
        backgroundColor: 'rgba(25, 118, 210, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4
      }]
    };
  }

  private processBarChartData(data: SensorData[]): any {
    // Agrupar datos por hora para el gráfico de barras
    const hourlyData = this.groupDataByHour(data);

    return {
      labels: Array.from(hourlyData.keys()).map(hour => `${hour}:00`),
      datasets: [{
        label: 'Promedio por Hora',
        data: Array.from(hourlyData.values()).map(values =>
          values.reduce((sum, val) => sum + val, 0) / values.length
        ),
        backgroundColor: 'rgba(25, 118, 210, 0.8)',
        borderColor: '#1976d2',
        borderWidth: 1
      }]
    };
  }

  private processDoughnutChartData(data: SensorData[]): any {
    // Agrupar por calidad de datos
    const qualityCounts = data.reduce((acc, d) => {
      acc[d.quality] = (acc[d.quality] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      labels: Object.keys(qualityCounts),
      datasets: [{
        data: Object.values(qualityCounts),
        backgroundColor: [
          '#4caf50', // excellent
          '#8bc34a', // good
          '#ff9800', // fair
          '#f44336', // poor
          '#9e9e9e'  // unknown
        ]
      }]
    };
  }

  private groupDataByHour(data: SensorData[]): Map<number, number[]> {
    const grouped = new Map<number, number[]>();

    data.forEach(d => {
      const hour = d.timestamp.getHours();
      if (!grouped.has(hour)) {
        grouped.set(hour, []);
      }
      grouped.get(hour)!.push(d.value);
    });

    return grouped;
  }

  private generateChartConfiguration(
    processedData: any,
    chartType: ChartType,
    options?: any
  ): any {
    const baseConfig = this.chartService.getDefaultConfiguration(chartType);

    return {
      ...baseConfig,
      data: processedData,
      options: {
        ...baseConfig.options,
        responsive: options?.responsive ?? true,
        maintainAspectRatio: options?.maintainAspectRatio ?? false,
        plugins: {
          ...baseConfig.options?.plugins,
          legend: {
            display: options?.showLegend ?? true
          }
        },
        scales: {
          ...baseConfig.options?.scales,
          x: {
            ...(baseConfig.options?.scales as any)?.x,
            grid: {
              display: options?.showGrid ?? true
            }
          },
          y: {
            ...(baseConfig.options?.scales as any)?.y,
            grid: {
              display: options?.showGrid ?? true
            }
          }
        },
        animation: {
          duration: options?.animationDuration ?? 1000
        }
      }
    };
  }

  private generateChartId(sensorId: string, chartType: ChartType): string {
    return `chart_${sensorId}_${chartType}_${Date.now()}`;
  }
}
