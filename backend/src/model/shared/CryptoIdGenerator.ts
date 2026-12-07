import { randomUUID } from 'node:crypto';
import type { IdGenerator } from './IdGenerator.js';

export class CryptoIdGenerator implements IdGenerator {
  next(): string {
    return randomUUID();
  }
}
