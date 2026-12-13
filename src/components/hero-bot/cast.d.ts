import type { BotCharacter } from './heroBot.js'

export interface CastMember {
  id: string
  name: string
  role: string
  tint: string
  blurb: string
  traits: string[]
  tries: Array<[string, string]>
  meet: Record<'greet' | 'reply' | 'move' | 'relieve' | 'handover' | 'woken', string[]>
  bot?: BotCharacter
}

export const CAST: CastMember[]
