/**
 * Error esperado de la aplicación: lleva un código estable que la capa HTTP traduce a un estado,
 * y un mensaje en lenguaje natural apto para mostrarse (y leerse en voz alta) al usuario.
 */
export abstract class ApplicationError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
