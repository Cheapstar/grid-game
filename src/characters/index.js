import { workerCharacter } from './worker/index.js';

export const characters = {
  [workerCharacter.id]: workerCharacter,
};

export const defaultCharacter = workerCharacter;

export function getCharacter(id) {
  return characters[id] || defaultCharacter;
}
