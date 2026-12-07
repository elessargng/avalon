# Avalon

Asistente accesible para jugar a **Avalon**, **La Resistencia** y **Quest** con el juego físico,
pensado ante todo para jugadores invidentes. Más adelante permitirá jugar online.

## Requisitos

- Node.js 24 o superior

## Puesta en marcha

```bash
npm install
npm run dev        # API en http://localhost:3000 y web en http://localhost:5173
```

## Scripts

| Comando             | Qué hace                                 |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Levanta backend y frontend en modo watch |
| `npm test`          | Ejecuta los tests de ambos paquetes      |
| `npm run lint`      | ESLint, con las reglas `jsx-a11y` strict |
| `npm run typecheck` | Comprobación de tipos                    |
| `npm run build`     | Compila ambos paquetes                   |

## Estructura

El backend sigue un MVC puro:

```
backend/src/
  model/         Reglas del juego, salas, persistencia y eventos en directo
    game/        Juegos, roles, bandos y qué sabe cada personaje
    room/        Sala, jugadores, RoomService y almacenamiento
  view/          Da forma al JSON público de cada recurso
  controller/    Lee la petición, llama al modelo y responde con la vista
  routes.ts      Tabla de rutas
  app.ts         Crea los modelos y los entrega a sus controladores
  main.ts        Arranca el servidor
frontend/src/
  api/           Cliente HTTP y tipos del contrato
  a11y/          Anunciador por voz, foco y títulos de página
  create-game/   Home: configuración de la partida
  room/          Sala virtual: unirse, invitar y ver el rol
```

## API

| Método y ruta                    | Qué hace                                               |
| -------------------------------- | ------------------------------------------------------ |
| `GET /api/games`                 | Juegos disponibles con sus bandos y personajes         |
| `GET /api/narration?gameId&playerCount&specialRoles&language` | Guion de la narración de ojos cerrados, con las variantes de cada frase |
| `POST /api/rooms`                | Crea una sala `{ gameId, playerCount, specialRoles }`  |
| `GET /api/rooms/:id`             | Estado público de la sala                              |
| `GET /api/rooms/:id/events`      | Server-Sent Events con cada cambio de la sala          |
| `POST /api/rooms/:id/players`    | Un jugador da su nombre y queda listo `{ name }`       |
| `GET /api/rooms/:id/role`        | Rol privado del jugador (`Authorization: Bearer <token>`) |
| `POST /api/rooms/:id/loyalty-reveals` | El jugador muestra su lealtad a otro `{ toPlayerId }` (Bearer) |
| `POST /api/rooms/:id/last-chance` | Empieza la Última Oportunidad del Bien de Quest (Bearer) |
| `POST /api/rooms/:id/last-chance/accusations` | Señala a dos jugadores `{ targetIds }` (Bearer) |
| `POST /api/rooms/:id/last-chance/duke` | El Duque baja una mano `{ hand: { accuserId, targetId } \| null }` (Bearer) |
| `POST /api/rooms/:id/last-chance/archduke` | El Archiduque cambia una mano `{ hand, newTargetId }`; `hand: null` para pasar (Bearer) |

## Accesibilidad

Es la prioridad absoluta del proyecto. Todo debe poder manejarse rápido y bien con lector de pantalla.

- HTML semántico: landmarks, jerarquía de encabezados y enlace para saltar al contenido.
- Los cambios de estado se anuncian con regiones vivas (`role="status"`), sin robar el foco.
- Foco siempre visible y soporte de `prefers-reduced-motion` y `forced-colors`.
- `eslint-plugin-jsx-a11y` (strict) en el lint y `axe-core` en los tests: una violación hace fallar la build.

## Narración

Hay un archivo de frases por idioma: [`narracion/es-ES/frases.json`](narracion/es-ES/frases.json) (español de España,
con «vosotros») y [`narracion/es-419/frases.json`](narracion/es-419/frases.json) (latinoamericano, con «ustedes»).
Cada variante se convierte en un audio `frontend/public/narracion/<idioma>/<id>-<n>.mp3`, donde `<n>` es la
posición de la variante en su lista, empezando por 1 (por ejemplo `es-419/merlin-abre-ojos-2.mp3`).

El botón «Narración» de la página de inicio compone el guion según la configuración elegida y reproduce, frase a
frase, una variante al azar en el idioma elegido, que se recuerda en el dispositivo.
