import { Component, Input, OnInit, OnDestroy, ViewChild, ElementRef, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Chart } from 'chart.js';
import { SensorData } from '../../../core/entities/sensor-data.entity';
import { Sensor } from '../../../core/entities/sensor.entity';
import { IChartService } from '../../../core/interfaces/chart-service.interface';
import { CHART_SERVICE_TOKEN } from '../../../core/tokens/injection-tokens';
import { Inject } from '@angular/core';

@Component({
  selector: 'app-sensor-line-chart',
  standalone: false,
  templateUrl: './sensor-line-chart.component.html',
  styleUrls: ['./sensor-line-chart.component.css']
})
export class SensorLineChartComponent implements OnInit, OnDestroy, OnChanges {
  @Input() sensorData: SensorData[] = [];
  @Input() sensor: Sensor | null = null;
  @Input() realTime: boolean = false;
  @Input() maxDataPoints: number = 20;

  @ViewChild('chartCanvas', { static: true }) chartCanvas!: ElementRef<HTMLCanvasElement>;

  chart: Chart | null = null;
  isLoading = false;

  private updateInterval: any;

  constructor(@Inject(CHART_SERVICE_TOKEN) private chartService: IChartService) {}

  ngOnInit(): void {
    this.initializeChart();
    if (this.realTime) {
      this.startRealTimeUpdates();
    }
  }

  ngOnDestroy(): void {
    if (this.chart) {
      this.chartService.destroyChart(this.chart);
    }
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['sensorData'] && this.chart) {
      this.updateChart();
    }
  }

  private initializeChart(): void {
    if (!this.chartCanvas) return;

    const ctx = this.chartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    this.chart = this.chartService.createLineChart(
      ctx,
      this.getFilteredData(),
      {
        showLegend: false,
        showGrid: true,
        animationDuration: 500
      }
    );
  }

  private updateChart(): void {
    if (!this.chart) return;

    this.chartService.updateChartData(this.chart, this.getFilteredData());
  }

  private getFilteredData(): SensorData[] {
    let filteredData = [...this.sensorData];

    // Los datos vienen ordenados por createdAt descendente, necesitamos invertirlos para la gráfica
    filteredData = filteredData.reverse();

    // Limitar número de puntos de datos (tomar los más recientes)
    if (filteredData.length > this.maxDataPoints) {
      filteredData = filteredData.slice(-this.maxDataPoints);
    }

    return filteredData;
  }

  private startRealTimeUpdates(): void {
    this.updateInterval = setInterval(() => {
      if (this.chart) {
        this.updateChart();
      }
    }, 5000); // Actualizar cada 5 segundos
  }

  getCurrentValue(): number {
    if (this.sensorData.length === 0) return 0;
    // Los datos vienen ordenados por createdAt descendente, el primer elemento es el más reciente
    return this.sensorData[0].value;
  }

  getCurrentTimestamp(): Date {
    if (this.sensorData.length === 0) return new Date();
    // Los datos vienen ordenados por createdAt descendente, el primer elemento es el más reciente
    return this.sensorData[0].timestamp;
  }
}
