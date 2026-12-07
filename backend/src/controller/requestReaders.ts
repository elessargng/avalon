import type { Request } from 'express';
import { ApplicationError } from '../model/shared/ApplicationError.js';

export class BadRequestError extends ApplicationError {
  readonly code = 'BAD_REQUEST';
}

export class MissingCredentialsError extends ApplicationError {
  readonly code = 'UNAUTHENTICATED';

  constructor() {
    super('Falta la credencial del jugador.');
  }
}

function field(body: unknown, name: string): unknown {
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>)[name] : undefined;
}

export function readString(body: unknown, name: string): string {
  const value = field(body, name);
  if (typeof value !== 'string') throw new BadRequestError(`El campo «${name}» debe ser un texto.`);
  return value;
}

export function readNumber(body: unknown, name: string): number {
  const value = field(body, name);
  if (typeof value !== 'number') throw new BadRequestError(`El campo «${name}» debe ser un número.`);
  return value;
}

export function readStringList(body: unknown, name: string): string[] {
  const value = field(body, name) ?? [];
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new BadRequestError(`El campo «${name}» debe ser una lista de textos.`);
  }
  return value;
}

export function readBearerToken(request: Request): string {
  const [scheme, token] = (request.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new MissingCredentialsError();
  return token;
}
