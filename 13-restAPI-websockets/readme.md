# Sistema de colas (tickets) — REST API + WebSockets

App tipo "sala de espera": la gente saca un ticket, los agentes (mesas/escritorios) lo piden para atenderlo, y una pantalla pública muestra en tiempo real qué ticket se atiende y en qué mesa.

## Qué se construye

Tres pantallas sobre un mismo backend:

- **Nuevo ticket** (público): genera un número de ticket.
- **Escritorio** (agente): ve pendientes, pide el siguiente ticket y lo marca como terminado.
- **Pantalla pública**: lista los últimos tickets atendidos y su mesa; se actualiza sola vía WebSocket, sin recargar.

Flujo: agente pide ticket → REST responde → backend emite evento WS → todas las pantallas conectadas se refrescan al instante.

## Stack

- Node + TypeScript (ESM, `node --watch`, sin bundler)
- Express 5 para la REST API y para servir el frontend
- `ws` para el servidor de WebSockets, montado sobre el mismo servidor HTTP que Express
- Frontend en JavaScript vanilla (sin framework)
- Tickets en memoria (sin BD): es un ejercicio de tiempo real, no de persistencia

## Arquitectura

```
src/
  app.ts                          punto de entrada
  config/                         envs, regex
  presentation/
    server.ts                     Express + arranque del WSS sobre el mismo http.Server
    routes.ts                     router raíz
    services/wss.service.ts       singleton del WebSocket server; broadcast de eventos
    tickets/
      routes.ts                   rutas REST de tickets
      controller.ts               controlador (recibe el TicketService por DI)
      ticket.service.ts           lógica: crear, pedir, marcar terminado, estado actual
```

Idea clave: el `TicketService` maneja el estado y, cuando cambia, llama al `WssService` para hacer broadcast. El WSS es un singleton porque hay un solo servidor de sockets por proceso.

## Endpoints REST (previstos)

| Método | Ruta                          | Qué hace                                  |
| ------ | ----------------------------- | ----------------------------------------- |
| GET    | `/api/tickets`                | todos los tickets                         |
| GET    | `/api/tickets/pending`        | pendientes por atender                    |
| GET    | `/api/tickets/last`           | últimos tickets atendidos (pantalla)      |
| GET    | `/api/tickets/draw/:agent`    | el agente pide el siguiente ticket        |
| PUT    | `/api/tickets/done/:ticketId` | marca el ticket como terminado            |

## Eventos WebSocket

- `on-ticket-count-changed` → cambió el número de pendientes
- `on-working-changed` → cambió la lista de tickets en atención

## Instalación

```bash
pnpm install
pnpm dev     # node --watch src/app.ts
```

Dependencias relevantes: [`ws`](https://www.npmjs.com/package/ws), `express`.

## Contexto

Sección 27 del curso *Node.js: De cero a experto* (DevTalles). Objetivo: conectar WebSockets con una API REST para disparar comunicación en tiempo real cuando ocurren los eventos.
