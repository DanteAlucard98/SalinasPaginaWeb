import { Injectable } from '@angular/core';
import { Chart, ChartConfiguration, ChartData, ChartOptions } from 'chart.js';

@Injectable({
  providedIn: 'root'
})
export class ChartService {

  constructor() {
    // Configuración global de Chart.js si es necesario
  }

  // Crear un gráfico de línea para datos de sensores en tiempo real
  createLineChart(ctx: CanvasRenderingContext2D, data: number[] = [], labels: string[] = []): Chart {
    const config: ChartConfiguration = {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Valor del Sensor',
          data: data,
          borderColor: '#1976d2',
          backgroundColor: 'rgba(25, 118, 210, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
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
        },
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

    return new Chart(ctx, config);
  }

  // Crear un gráfico de barras para comparar múltiples sensores
  createBarChart(ctx: CanvasRenderingContext2D, data: number[] = [], labels: string[] = []): Chart {
    const config: ChartConfiguration = {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Valores de Sensores',
          data: data,
          backgroundColor: [
            'rgba(25, 118, 210, 0.8)',
            'rgba(76, 175, 80, 0.8)',
            'rgba(255, 152, 0, 0.8)',
            'rgba(244, 67, 54, 0.8)',
            'rgba(156, 39, 176, 0.8)'
          ],
          borderColor: [
            '#1976d2',
            '#4caf50',
            '#ff9800',
            '#f44336',
            '#9c27b0'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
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
        },
        plugins: {
          legend: {
            display: true,
            position: 'top'
          }
        }
      }
    };

    return new Chart(ctx, config);
  }

  // Crear un gráfico de dona para mostrar el estado de los sensores
  createDoughnutChart(ctx: CanvasRenderingContext2D, online: number, offline: number, warning: number): Chart {
    const config: ChartConfiguration = {
      type: 'doughnut',
      data: {
        labels: ['Online', 'Offline', 'Warning'],
        datasets: [{
          data: [online, offline, warning],
          backgroundColor: [
            '#4caf50',
            '#f44336',
            '#ff9800'
          ],
          borderColor: [
            '#388e3c',
            '#d32f2f',
            '#f57c00'
          ],
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom'
          },
          tooltip: {
            callbacks: {
              label: function(context: any) {
                const label = context.label || '';
                const value = context.parsed;
                const dataArray = context.dataset.data as number[];
                const total = dataArray.reduce((sum: number, item: any) => {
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

    return new Chart(ctx, config);
  }

  // Actualizar datos de un gráfico existente
  updateChartData(chart: Chart, newData: number[], newLabels?: string[]): void {
    chart.data.datasets[0].data = newData;
    if (newLabels) {
      chart.data.labels = newLabels;
    }
    chart.update('none'); // Actualización sin animación para mejor rendimiento
  }

  // Agregar un nuevo punto de datos a un gráfico de línea
  addDataPoint(chart: Chart, value: number, label?: string): void {
    const dataset = chart.data.datasets[0];
    const labels = chart.data.labels as string[];

    // Agregar el nuevo valor
    dataset.data.push(value);

    // Agregar nueva etiqueta si se proporciona
    if (label) {
      labels.push(label);
    } else {
      labels.push(new Date().toLocaleTimeString());
    }

    // Mantener solo los últimos 20 puntos para mejor rendimiento
    if (dataset.data.length > 20) {
      dataset.data.shift();
      labels.shift();
    }

    chart.update('none');
  }

  // Destruir un gráfico
  destroyChart(chart: Chart): void {
    chart.destroy();
  }
}
