import type { Room, Player, RoomCategory, Round, Answer, Score, PlayerSession } from '@/lib/types'

export interface GamePhaseProps {
  room: Room
  players: Player[]
  categories: RoomCategory[]
  rounds: Round[]
  answers: Answer[]
  scores: Score[]
  currentRound: Round | null
  session: PlayerSession
  isOrganizer: boolean
  roomId: string
  code: string
  refetch: () => void
}
