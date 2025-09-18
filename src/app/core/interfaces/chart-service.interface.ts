import { Chart, ChartConfiguration } from 'chart.js';
import { SensorData } from '../entities/sensor-data.entity';

export interface IChartService {
  // Crear gráficos
  createLineChart(
    ctx: CanvasRenderingContext2D,
    data: SensorData[],
    options?: ChartOptions
  ): Chart;

  createBarChart(
    ctx: CanvasRenderingContext2D,
    data: SensorData[],
    options?: ChartOptions
  ): Chart;

  createDoughnutChart(
    ctx: CanvasRenderingContext2D,
    data: ChartDataPoint[],
    options?: ChartOptions
  ): Chart;

  // Actualizar gráficos
  updateChartData(chart: Chart, newData: SensorData[]): void;
  addDataPoint(chart: Chart, dataPoint: SensorData): void;
  removeDataPoint(chart: Chart, index: number): void;

  // Gestión de gráficos
  destroyChart(chart: Chart): void;
  resizeChart(chart: Chart): void;

  // Configuración
  setChartTheme(theme: ChartTheme): void;
  getDefaultConfiguration(chartType: ChartType): ChartConfiguration;
}

export interface ChartOptions {
  title?: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  animationDuration?: number;
  responsive?: boolean;
  maintainAspectRatio?: boolean;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export enum ChartTheme {
  LIGHT = 'light',
  DARK = 'dark',
  MATERIAL = 'material'
}

export enum ChartType {
  LINE = 'line',
  BAR = 'bar',
  DOUGHNUT = 'doughnut',
  PIE = 'pie',
  RADAR = 'radar'
}
