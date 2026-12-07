export interface ErrorResource {
  readonly error: { readonly code: string; readonly message: string };
}

export function renderError(code: string, message: string): ErrorResource {
  return { error: { code, message } };
}
