/** A character laid over the classic bot: its look, mood, reactions and lines. `CLASSIC` in heroBot.js lists every field. */
export type BotCharacter = { readonly [field: string]: unknown }

/** Stage directions for a bot whose host a director moves around (troupe.js). */
export interface BotActor {
  readonly asleep: boolean
  readonly hovered: boolean
  readonly busy: boolean
  walk(dir: -1 | 0 | 1): void
  face(side: number, seconds: number): void
  emote(...steps: Array<[string, number]>): void
  tell(line: string, side?: number): void
  speak(moment: string, chance?: number): void
  hop(v?: number): void
  cheer(v?: number): void
  nudge(v?: number): void
  sparkle(side: number, n?: number): void
  wake(): void
  warm(): Promise<unknown>
  call(): void
}

export type BotMount = (() => void) & { actor: BotActor }

/** Mounts the bot into `host` and returns a function that tears it down. Without a character it is the classic hero bot. */
export function mountHeroBot(host: HTMLElement, character?: BotCharacter): BotMount
