import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { SensorData } from '../entities/sensor-data.entity';
import { ISensorRepository, BackendResponse } from '../interfaces/sensor-repository.interface';
import { SENSOR_REPOSITORY_TOKEN } from '../tokens/injection-tokens';

export interface GetSensorDataRequest {
  sensorId: string;
  limit?: number;
  startTime?: Date;
  endTime?: Date;
}

export interface GetSensorDataResponse {
  ok: boolean;
  items: any[]; // Datos raw del backend
  data?: SensorData[]; // Datos mapeados (opcional para compatibilidad)
  total?: number;
  hasMore?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class GetSensorDataUseCase {
  constructor(@Inject(SENSOR_REPOSITORY_TOKEN) private sensorRepository: ISensorRepository) {}

  execute(request: GetSensorDataRequest): Observable<GetSensorDataResponse> {
    return new Observable(observer => {
      let dataObservable: Observable<BackendResponse>;

      if (request.startTime && request.endTime) {
        // Para rangos de tiempo, necesitamos usar el método específico
        // Por ahora, usamos getSensorData como fallback
        dataObservable = this.sensorRepository.getSensorData(
          request.sensorId,
          request.limit
        );
      } else {
        dataObservable = this.sensorRepository.getSensorData(
          request.sensorId,
          request.limit
        );
      }

      dataObservable.subscribe({
        next: (backendResponse) => {
          // El repositorio devuelve la respuesta completa del backend {ok, items}
          const response: GetSensorDataResponse = {
            ok: backendResponse.ok,
            items: backendResponse.items || [],
            data: backendResponse.items || [], // Para compatibilidad
            total: backendResponse.items ? backendResponse.items.length : 0,
            hasMore: request.limit ? (backendResponse.items ? backendResponse.items.length === request.limit : false) : false
          };
          observer.next(response);
          observer.complete();
        },
        error: (error) => observer.error(error)
      });
    });
  }
}
