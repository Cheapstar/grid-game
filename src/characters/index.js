import { developer, staff } from './roster.js';

export const roster = [developer, ...staff];
export const characters = Object.fromEntries(roster.map(character => [character.id, character]));
export const defaultCharacter = developer;

export function getCharacter(id) {
  return Object.hasOwn(characters, id) ? characters[id] : defaultCharacter;
}
