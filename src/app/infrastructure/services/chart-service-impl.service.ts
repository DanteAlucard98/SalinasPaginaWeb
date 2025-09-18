import { Injectable } from '@angular/core';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { SensorData } from '../../core/entities/sensor-data.entity';
import { IChartService, ChartOptions, ChartDataPoint, ChartTheme, ChartType } from '../../core/interfaces/chart-service.interface';

// Registrar todos los componentes de Chart.js
Chart.register(...registerables);

@Injectable({
  providedIn: 'root'
})
export class ChartServiceImplementation implements IChartService {
  private currentTheme: ChartTheme = ChartTheme.MATERIAL;

  constructor() {
    this.setupChartDefaults();
  }

  // Crear gráficos
  createLineChart(
    ctx: CanvasRenderingContext2D,
    data: SensorData[],
    options?: ChartOptions
  ): Chart {
    const config = this.getDefaultConfiguration(ChartType.LINE);
    config.data = this.processLineChartData(data);
    config.options = this.mergeOptions(config.options, options);

    return new Chart(ctx, config);
  }

  createBarChart(
    ctx: CanvasRenderingContext2D,
    data: SensorData[],
    options?: ChartOptions
  ): Chart {
    const config = this.getDefaultConfiguration(ChartType.BAR);
    config.data = this.processBarChartData(data);
    config.options = this.mergeOptions(config.options, options);

    return new Chart(ctx, config);
  }

  createDoughnutChart(
    ctx: CanvasRenderingContext2D,
    data: ChartDataPoint[],
    options?: ChartOptions
  ): Chart {
    const config = this.getDefaultConfiguration(ChartType.DOUGHNUT);
    config.data = this.processDoughnutChartData(data);
    config.options = this.mergeOptions(config.options, options);

    return new Chart(ctx, config);
  }

  // Actualizar gráficos
  updateChartData(chart: Chart, newData: SensorData[]): void {
    const chartType = (chart.config as any).type as ChartType;

    switch (chartType) {
      case ChartType.LINE:
        chart.data = this.processLineChartData(newData);
        break;
      case ChartType.BAR:
        chart.data = this.processBarChartData(newData);
        break;
      default:
        chart.data = this.processLineChartData(newData);
    }

    chart.update('none');
  }

  addDataPoint(chart: Chart, dataPoint: SensorData): void {
    const dataset = chart.data.datasets[0];
    const labels = chart.data.labels as string[];

    // Agregar el nuevo valor
    dataset.data.push(dataPoint.value);

    // Agregar nueva etiqueta
    labels.push(dataPoint.timestamp.toLocaleTimeString());

    // Mantener solo los últimos 20 puntos para mejor rendimiento
    if (dataset.data.length > 20) {
      dataset.data.shift();
      labels.shift();
    }

    chart.update('none');
  }

  removeDataPoint(chart: Chart, index: number): void {
    const dataset = chart.data.datasets[0];
    const labels = chart.data.labels as string[];

    if (index >= 0 && index < dataset.data.length) {
      dataset.data.splice(index, 1);
      labels.splice(index, 1);
      chart.update('none');
    }
  }

  // Gestión de gráficos
  destroyChart(chart: Chart): void {
    chart.destroy();
  }

  resizeChart(chart: Chart): void {
    chart.resize();
  }

  // Configuración
  setChartTheme(theme: ChartTheme): void {
    this.currentTheme = theme;
    this.setupChartDefaults();
  }

  getDefaultConfiguration(chartType: ChartType): ChartConfiguration {
    const baseConfig: ChartConfiguration = {
      type: chartType,
      data: {
        labels: [],
        datasets: []
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top'
          },
          tooltip: {
            mode: 'index',
            intersect: false
          }
        },
        interaction: {
          mode: 'nearest',
          axis: 'x',
          intersect: false
        }
      }
    };

    // Configuraciones específicas por tipo
    switch (chartType) {
      case ChartType.LINE:
        return this.getLineChartConfiguration(baseConfig);
      case ChartType.BAR:
        return this.getBarChartConfiguration(baseConfig);
      case ChartType.DOUGHNUT:
        return this.getDoughnutChartConfiguration(baseConfig);
      default:
        return baseConfig;
    }
  }

  private setupChartDefaults(): void {
    // Configuración global de Chart.js según el tema
    const theme = this.getThemeColors();

    Chart.defaults.color = theme.textColor;
    Chart.defaults.borderColor = theme.borderColor;
    Chart.defaults.backgroundColor = theme.backgroundColor;
  }

  private getThemeColors(): any {
    switch (this.currentTheme) {
      case ChartTheme.DARK:
        return {
          textColor: '#ffffff',
          borderColor: '#666666',
          backgroundColor: 'rgba(255, 255, 255, 0.1)'
        };
      case ChartTheme.MATERIAL:
        return {
          textColor: '#333333',
          borderColor: '#e0e0e0',
          backgroundColor: 'rgba(25, 118, 210, 0.1)'
        };
      default:
        return {
          textColor: '#333333',
          borderColor: '#e0e0e0',
          backgroundColor: 'rgba(25, 118, 210, 0.1)'
        };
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

  private processDoughnutChartData(data: ChartDataPoint[]): any {
    return {
      labels: data.map(d => d.label),
      datasets: [{
        data: data.map(d => d.value),
        backgroundColor: data.map(d => d.color || '#1976d2'),
        borderColor: '#ffffff',
        borderWidth: 2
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

  private getLineChartConfiguration(baseConfig: ChartConfiguration): ChartConfiguration {
    return {
      ...baseConfig,
      options: {
        ...baseConfig.options,
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            }
          },
          x: {
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            }
          }
        }
      }
    };
  }

  private getBarChartConfiguration(baseConfig: ChartConfiguration): ChartConfiguration {
    return {
      ...baseConfig,
      options: {
        ...baseConfig.options,
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            }
          },
          x: {
            grid: {
              color: 'rgba(0, 0, 0, 0.1)'
            }
          }
        }
      }
    };
  }

  private getDoughnutChartConfiguration(baseConfig: ChartConfiguration): ChartConfiguration {
    return {
      ...baseConfig,
      options: {
        ...baseConfig.options,
        plugins: {
          ...baseConfig.options?.plugins,
          legend: {
            position: 'bottom'
          },
          tooltip: {
            callbacks: {
              label: function(context: any) {
                const label = context.label || '';
                const value = context.parsed;
                const total = context.dataset.data.reduce((sum: number, item: any) => {
                  return sum + (typeof item === 'number' ? item : 0);
                }, 0);
                const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
                return `${label}: ${value} (${percentage}%)`;
              }
            }
          }
        }
      }
    };
  }

  private mergeOptions(defaultOptions: any, customOptions?: ChartOptions): any {
    if (!customOptions) return defaultOptions;

    return {
      ...defaultOptions,
      responsive: customOptions.responsive ?? defaultOptions.responsive,
      maintainAspectRatio: customOptions.maintainAspectRatio ?? defaultOptions.maintainAspectRatio,
      plugins: {
        ...defaultOptions.plugins,
        legend: {
          ...defaultOptions.plugins?.legend,
          display: customOptions.showLegend ?? defaultOptions.plugins?.legend?.display
        }
      },
      scales: {
        ...defaultOptions.scales,
        x: {
          ...defaultOptions.scales?.x,
          grid: {
            ...defaultOptions.scales?.x?.grid,
            display: customOptions.showGrid ?? defaultOptions.scales?.x?.grid?.display
          }
        },
        y: {
          ...defaultOptions.scales?.y,
          grid: {
            ...defaultOptions.scales?.y?.grid,
            display: customOptions.showGrid ?? defaultOptions.scales?.y?.grid?.display
          }
        }
      },
      animation: {
        ...defaultOptions.animation,
        duration: customOptions.animationDuration ?? defaultOptions.animation?.duration
      }
    };
  }
}
