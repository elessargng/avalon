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

/** Un texto opcional: null si el campo no viene. */
export function readOptionalString(body: unknown, name: string): string | null {
  return field(body, name) == null ? null : readString(body, name);
}

/** Una mano de la Última Oportunidad ({ accuserId, targetId }), o null para pasar. */
export function readHand(body: unknown, name: string): { accuserId: string; targetId: string } | null {
  const value = field(body, name);
  if (value == null) return null;
  return { accuserId: readString(value, 'accuserId'), targetId: readString(value, 'targetId') };
}

export function readStringList(body: unknown, name: string): string[] {
  const value = field(body, name) ?? [];
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new BadRequestError(`El campo «${name}» debe ser una lista de textos.`);
  }
  return value;
}

/** Número entero de la URL, como `?playerCount=5`. */
export function readIntegerParam(query: unknown, name: string): number {
  const value = Number(readString(query, name));
  if (!Number.isInteger(value)) throw new BadRequestError(`El parámetro «${name}» debe ser un número entero.`);
  return value;
}

/** Lista separada por comas en la URL, como `?specialRoles=merlin,assassin`; vacía si no viene. */
export function readListParam(query: unknown, name: string): string[] {
  if (field(query, name) == null) return [];
  return readString(query, name)
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

export function readBearerToken(request: Request): string {
  const [scheme, token] = (request.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new MissingCredentialsError();
  return token;
}
