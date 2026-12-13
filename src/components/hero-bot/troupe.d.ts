import type { CastMember } from './cast.js'
import type { mountHeroBot } from './heroBot.js'

/** Runs the whole cast in the hero's artwork slot and returns a function that tears it down. */
export function mountTroupe(slot: HTMLElement, mount: typeof mountHeroBot, cast: CastMember[]): () => void
