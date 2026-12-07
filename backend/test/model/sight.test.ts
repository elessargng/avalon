import { describe, expect, it } from 'vitest';
import { AVALON } from '../../src/model/game/catalog/avalon.js';
import { QUEST } from '../../src/model/game/catalog/quest.js';
import { RESISTANCE } from '../../src/model/game/catalog/resistance.js';
import type { SightContext } from '../../src/model/game/GameDefinition.js';

const ctx = (overrides: Partial<SightContext> = {}): SightContext => ({
  playerCount: 7,
  targetIsFirstLeader: false,
  ...overrides,
});

describe('La Resistencia', () => {
  it('los espías se reconocen entre sí', () => {
    expect(RESISTANCE.sight('spy', 'spy', ctx())).toBe('Espía');
    expect(RESISTANCE.sight('resistance-member', 'spy', ctx())).toBeNull();
  });
});

describe('Avalon', () => {
  const sees = (viewer: Parameters<typeof AVALON.sight>[0], target: Parameters<typeof AVALON.sight>[1]) =>
    AVALON.sight(viewer, target, ctx());

  it('Merlín ve al mal salvo a Mordred, y sí ve a Oberón', () => {
    expect(sees('merlin', 'assassin')).toBe('Del bando del mal');
    expect(sees('merlin', 'oberon')).toBe('Del bando del mal');
    expect(sees('merlin', 'mordred')).toBeNull();
    expect(sees('merlin', 'percival')).toBeNull();
  });

  it('Percival ve a Merlín y a Morgana sin distinguirlos', () => {
    expect(sees('percival', 'merlin')).toBe('Merlín o Morgana');
    expect(sees('percival', 'morgana')).toBe('Merlín o Morgana');
    expect(sees('percival', 'assassin')).toBeNull();
  });

  it('el mal se reconoce, salvo Oberón, que ni ve ni es visto', () => {
    expect(sees('mordred', 'minion')).toBe('Esbirro de Mordred');
    expect(sees('assassin', 'oberon')).toBeNull();
    expect(sees('oberon', 'assassin')).toBeNull();
  });

  it('los leales no conocen a nadie', () => {
    expect(sees('loyal-servant', 'merlin')).toBeNull();
    expect(sees('loyal-servant', 'minion')).toBeNull();
  });
});

describe('Quest', () => {
  it('los esbirros se reconocen, pero no a la Cazadora Tuerta con 6 o más jugadores', () => {
    expect(QUEST.sight('morgan-le-fay', 'minion', ctx())).toBe('Esbirro de Mordred');
    expect(QUEST.sight('minion', 'morgan-le-fay', ctx())).toBe('Esbirro de Mordred');
    expect(QUEST.sight('minion', 'blind-hunter', ctx({ playerCount: 6 }))).toBeNull();
  });

  it('con 4 o 5 jugadores los esbirros sí reconocen a la Cazadora Tuerta', () => {
    expect(QUEST.sight('morgan-le-fay', 'blind-hunter', ctx({ playerCount: 5 }))).toBe('Cazadora Tuerta');
  });

  it('la Cazadora Tuerta no conoce a nadie', () => {
    expect(QUEST.sight('blind-hunter', 'morgan-le-fay', ctx({ playerCount: 4 }))).toBeNull();
  });

  it('el Clérigo conoce la lealtad del primer líder, y el Alborotador aparenta ser del mal', () => {
    const leader = ctx({ targetIsFirstLeader: true });
    expect(QUEST.sight('cleric', 'duke', leader)).toBe('Primer líder: del bando del bien');
    expect(QUEST.sight('cleric', 'minion', leader)).toBe('Primer líder: del bando del mal');
    expect(QUEST.sight('cleric', 'troublemaker', leader)).toBe('Primer líder: del bando del mal');
    expect(QUEST.sight('cleric', 'minion', ctx())).toBeNull();
  });

  it('el bien no conoce a nadie más', () => {
    expect(QUEST.sight('duke', 'minion', ctx())).toBeNull();
  });
});
