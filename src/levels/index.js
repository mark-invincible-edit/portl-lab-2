import { LEVEL_LOBBY } from './lobby.js';
import { LEVEL_CHAMBER01 } from './chamber01.js';
import { LEVEL_CHAMBER02 } from './chamber02.js';
import { LEVEL_CHAMBER03 } from './chamber03.js';
import { LEVEL_CHAMBER04 } from './chamber04.js';
import { LEVEL_CHAMBER05 } from './chamber05.js';
import { LEVEL_CHAMBER06 } from './chamber06.js';
import { LEVEL_CHAMBER07 } from './chamber07.js';
import { LEVEL_CHAMBER08 } from './chamber08.js';
import { LEVEL_CHAMBER09 } from './chamber09.js';
import { LEVEL_CHAMBER10 } from './chamber10.js';
import { LEVEL_BETRAYAL } from './betrayal.js';
import { LEVEL_MAINTENANCE } from './maintenance.js';
import { LEVEL_SECURITY } from './security.js';
import { LEVEL_COLLAPSE } from './collapse.js';
import { LEVEL_CORE } from './core.js';
import { LEVEL_ENDING } from './ending.js';

/** Campaign order: lobby, 10 authored trials, betrayal, 4 escape sectors, surface ending. */
export const LEVELS = [
  LEVEL_LOBBY,
  LEVEL_CHAMBER01,
  LEVEL_CHAMBER02,
  LEVEL_CHAMBER03,
  LEVEL_CHAMBER04,
  LEVEL_CHAMBER05,
  LEVEL_CHAMBER06,
  LEVEL_CHAMBER07,
  LEVEL_CHAMBER08,
  LEVEL_CHAMBER09,
  LEVEL_CHAMBER10,
  LEVEL_BETRAYAL,
  LEVEL_MAINTENANCE,
  LEVEL_SECURITY,
  LEVEL_COLLAPSE,
  LEVEL_CORE,
  LEVEL_ENDING
];

export const LEVEL_BY_ID = new Map(LEVELS.map((level) => [level.id, level]));
export function getLevelById(id) { return LEVEL_BY_ID.get(id) || null; }
