import { NgModule } from '@angular/core';
import { SocketRepositoryService } from '../../infrastructure/services/socket-repository.service';
import { ChartServiceImplementation } from '../../infrastructure/services/chart-service-impl.service';
import { NotificationServiceImplementation } from '../../infrastructure/services/notification-service-impl.service';
import { SENSOR_REPOSITORY_TOKEN, CHART_SERVICE_TOKEN, NOTIFICATION_SERVICE_TOKEN } from '../tokens/injection-tokens';

@NgModule({
  providers: [
    // Inyección de dependencias para Clean Architecture
    {
      provide: SENSOR_REPOSITORY_TOKEN,
      useClass: SocketRepositoryService
    },
    {
      provide: CHART_SERVICE_TOKEN,
      useClass: ChartServiceImplementation
    },
    {
      provide: NOTIFICATION_SERVICE_TOKEN,
      useClass: NotificationServiceImplementation
    }
  ]
})
export class DependencyInjectionModule { }
