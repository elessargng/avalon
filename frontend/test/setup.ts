import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

// Se registran los matchers sobre el mismo `expect` que usan los tests.
// `@testing-library/jest-dom/vitest` importa vitest por su cuenta y, en Windows,
// `npm -w` (unidad en minúscula) acaba cargando una segunda instancia.
expect.extend(matchers);

afterEach(() => {
  cleanup();
  localStorage.clear();
});
