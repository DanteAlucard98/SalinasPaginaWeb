import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket: Socket;
  private url = 'https://sensoressal.duckdns.org'; // URL del servidor de producción

  constructor() {
    this.socket = io(this.url, {
      transports: ['websocket', 'polling']
    });
  }

  // Conectar al socket
  connect(): void {
    this.socket.connect();
  }

  // Desconectar del socket
  disconnect(): void {
    this.socket.disconnect();
  }

  // Enviar datos al servidor
  emit(event: string, data: any): void {
    this.socket.emit(event, data);
  }

  // Escuchar eventos del servidor
  listen(event: string): Observable<any> {
    return new Observable((subscriber) => {
      this.socket.on(event, (data) => {
        subscriber.next(data);
      });
    });
  }

  // Obtener el estado de conexión
  get isConnected(): boolean {
    return this.socket.connected;
  }

  // Escuchar eventos de conexión
  onConnect(): Observable<void> {
    return new Observable((subscriber) => {
      this.socket.on('connect', () => {
        subscriber.next();
      });
    });
  }

  // Escuchar eventos de desconexión
  onDisconnect(): Observable<void> {
    return new Observable((subscriber) => {
      this.socket.on('disconnect', () => {
        subscriber.next();
      });
    });
  }
}
