# CLAUDE.md

**avalon**: asistente accesible para jugar a **Avalon**, **La Resistencia** y **Quest** (Director's Cut, PDF en la raíz),
pensado ante todo para jugadores invidentes, con el juego físico y, después, online. Se hace sobre **juego-base** (repo `elessargng/juego-base`), que llega como paquetes de npm:
`@elessargng/juego-base-backend` (salas, socket.io, PostgreSQL, permisos por uso, vista por espectador),
`@elessargng/juego-base-frontend` (anunciador, foco, diálogos, controles, cliente de sala, estilos) y
`@elessargng/juego-base-config` (ESLint y tsconfig).

- `backend/`: el servidor. Sirve también la web compilada. Sus migraciones, en `backend/migraciones/*.sql`.
- `frontend/`: la web (React, Vite, Tailwind 4 con los tokens de la base).
- `deploy/`: lo que se despliega en hedwig.es (`https://hedwig.es/avalon`), con el Postgres y el Nginx de hedwig-servidor.

Lo genérico (sirve a cualquier juego) se hace en juego-base, se publica y aquí se sube la versión; aquí solo va lo de este juego.
Para probar un cambio de la base sin publicarlo: `npm link` de sus paquetes.

## Migración a juego-base (en curso)

Hasta ahora el backend era un MVC propio (`model/ view/ controller/`, salas en memoria, SSE) y el frontend tenía su
propio kit de accesibilidad. El paso siguiente es pasarlo a juego-base sin perder nada de lo que funciona (sus tests
son la red de seguridad):
- Backend: a las capas de abajo, con las salas, el socket.io y el PostgreSQL de la base; `BASE_PATH=/avalon`.
- Frontend: `useSala`, el anunciador, los componentes y los estilos (tema «Avalon» sobre sus tokens) de la base.
- Narración: los audios pregrabados se sirven en `/avalon/narracion/…`; la herramienta que los genera va aparte.

Mientras dure, lo que no esté migrado sigue sus reglas antiguas; lo nuevo, ya las de aquí.

## Accesibilidad con lector de pantalla: innegociable

Todo tiene que poder usarse con lector de pantalla (NVDA, JAWS, VoiceOver, TalkBack), y **de forma eficiente**:
el lector solo anuncia lo que le sirve al usuario, ni más ni menos. Un cambio que no lo cumpla no está terminado.
Además la UI es **premium**: atractiva también para quien ve. Si chocan, gana la accesibilidad.

### Que se entienda
- `lang="es"` en cada HTML; un fragmento en otro idioma lleva su `lang`.
- Cada página tiene un `<title>` propio y un único `<h1>`; títulos h1 → h2 → h3 sin saltos.
- Regiones con su elemento (`header`, `nav` solo si hay navegación, un `main`, `footer`), sin regiones de más.
- Controles nativos antes que ARIA: `<button>` para acciones, `<a href>` para ir a otro sitio, `<input>`/`<select>` con `<label>`. Nada de `div` con `onClick`.
- Nombre accesible corto y claro. Si solo hay icono, `aria-label` sin repetir el tipo («Cerrar», no «botón cerrar»).
- Estados con `aria-pressed`, `aria-expanded`, `aria-current`, `aria-invalid` + `aria-describedby`.
- Todo con teclado, con foco visible y en el orden visual.

### Que no lea de más
- Decoración fuera del árbol de accesibilidad: `alt=""`, `aria-hidden="true"`. No repetir lo que dice el texto de al lado; `title` no sustituye al nombre.
- Avisos (`aria-live`) solo para lo que hay que saber en el momento: `polite` por defecto, `assertive` solo para lo urgente; breves y sin repetir lo que ya está en pantalla. Se generan con el anunciador de `@elessargng/juego-base-frontend`.
- **Un aviso nunca lleva información secreta**: el lector puede sonar en voz alta en la mesa.
- Modal: el foco entra (`role="dialog"`, `aria-modal`, `aria-labelledby`) y al cerrar vuelve a quien lo abrió. Al cambiar de vista, el foco va al nuevo título.
- Animaciones con `prefers-reduced-motion`; colores que aguanten `forced-colors`.
- La web no hace sonidos. La única excepción es la narración pregrabada, que es opcional y nunca sustituye a los avisos.

### Cómo se comprueba
- Cada componente nuevo lleva un test con `axe-core` (`expectNoAxeViolations`) y otro que compruebe por rol y nombre accesible (Testing Library) lo que anuncia el lector.
- `eslint-plugin-jsx-a11y` en modo `strict` sin errores.
- Al terminar un cambio de interfaz, se repasa con Tab y por títulos qué anunciaría el lector, y se cuenta en el resumen del cambio.

## Backend: las capas de lasectaweb

En `src/` solo hay `controllers/ services/ models/ dto/ interfaces/ repositories/ database/ config/`, más `app.ts`, `routes.ts` y `main.ts`.
El test de arquitectura (`describirArquitectura` de `@elessargng/juego-base-backend/pruebas/arquitectura`) lo vigila en cada servidor:

- Los controladores son finos: traducen HTTP o socket y llaman a su servicio. No importan modelos ni repositorios.
  Cada manejador HTTP declara su ruta con un decorador (`@Get`, `@Post`…) y la clase su prefijo con `@Controlador`.
- Los servicios coordinan: construyen los modelos con sus repositorios y montan los DTO que ve cada uno.
- Los modelos tienen la lógica. No usan servicios, controladores, repositorios concretos ni la configuración, y no sacan el azar de `Math.random`: se les pasa un `Azar`.
- `dto/` e `interfaces/`: un tipo por archivo, que se llama como él (`XDto`, `IXRepository`).
- Solo `database/` conoce el motor (`pg`).
- `app.ts` crea los servicios y los controladores y los conecta; los repositorios los crean los servicios.
- Imports con extensión `.js` (ESM NodeNext).

## Base de datos

En producción, la única instancia de PostgreSQL de hedwig-servidor, con **una base de datos por juego**: este juego solo conoce
su `DATABASE_URL`. En desarrollo, la de `docker-compose.yml` (`npm run db`).

## Verificación antes de dar algo por terminado

`npm run lint && npm run typecheck && npm test && npm run build`

## Trampas conocidas

- En Windows, `npm -w` arranca con la unidad en minúscula (`c:\`) y Vite puede cargar dos instancias de `vitest`.
  Por eso el setup de los tests de web (`@elessargng/juego-base-frontend/pruebas/setup`) registra los matchers de jest-dom
  con `expect.extend` y no usa `@testing-library/jest-dom/vitest`.
- `eslint-plugin-jsx-a11y` aún no admite ESLint 10: ESLint está fijado a la versión 9.
- Los decoradores de rutas son `experimentalDecorators`: los estándar no los transforma vitest.
- `npm install` necesita `NODE_AUTH_TOKEN` (un token de GitHub con `read:packages`): los paquetes de la base están en GitHub Packages.
