# CLAUDE.md

Monorepo con npm workspaces: `backend/` (API Express + TS) y `frontend/` (React + Vite + TS).

## Reglas

- **Accesibilidad con lector de pantalla: innegociable.** Cada componente nuevo lleva un test con `axe-core`
  y otro que compruebe por rol y nombre accesible (Testing Library) lo que anuncia el lector.
- **UI premium**: atractiva también para quien ve, sin sacrificar nunca la accesibilidad.
- **Backend en MVC puro** (SOLID / Clean Code):
  - Solo existen `model/`, `view/` y `controller/`, más `routes.ts`, `app.ts` y `main.ts`.
  - Nada de `infrastructure/`, `ports/`, `adapters/` ni casos de uso de estilo hexagonal.
  - El modelo contiene la lógica, la persistencia y los eventos, y no importa `express`.
  - Los controladores son finos y las vistas definen el contrato JSON.
  - Las dependencias se crean solo en `app.ts`.
- Imports del backend con extensión `.js` (ESM NodeNext).

## Verificación antes de dar algo por terminado

`npm run lint && npm run typecheck && npm test && npm run build`

## Trampas conocidas

- En Windows, `npm -w` arranca con la unidad en minúscula (`c:\`) y Vite puede cargar dos instancias de `vitest`.
  Por eso `frontend/test/setup.ts` registra los matchers de jest-dom con `expect.extend`
  y no usa `@testing-library/jest-dom/vitest`.
- `eslint-plugin-jsx-a11y` aún no admite ESLint 10: ESLint está fijado a la versión 9.
