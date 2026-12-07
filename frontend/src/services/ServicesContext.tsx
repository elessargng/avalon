import { createContext, useContext, type ReactNode } from 'react';
import type { AvalonApi } from '../api/AvalonApi';
import type { NarrationPlayer } from '../narration/NarrationPlayer';
import type { SeatStorage } from './SeatStorage';

export interface Services {
  readonly api: AvalonApi;
  readonly seats: SeatStorage;
  readonly narrator: NarrationPlayer;
}

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ services, children }: { services: Services; children: ReactNode }) {
  return <ServicesContext value={services}>{children}</ServicesContext>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices debe usarse dentro de <ServicesProvider>');
  return services;
}
