export interface HealthResource {
  readonly status: 'ok';
}

export function renderHealth(): HealthResource {
  return { status: 'ok' };
}
