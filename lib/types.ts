// Tipos de dominio del juego Tutti Frutti

export type RoomStatus = 'lobby' | 'playing' | 'scoring' | 'round_results' | 'finished'
export type RoundStatus = 'playing' | 'scoring' | 'finished'

export interface Room {
  id: string
  code: string
  status: RoomStatus
  organizer_token: string
  created_at: string
}

export interface Player {
  id: string
  room_id: string
  name: string
  session_token: string
  is_organizer: boolean
  created_at: string
}

export interface RoomCategory {
  id: string
  room_id: string
  name: string
  position: number
}

export interface Round {
  id: string
  room_id: string
  round_number: number
  letter: string
  status: RoundStatus
  created_at: string
}

export interface Answer {
  id: string
  round_id: string
  player_id: string
  category_id: string
  answer_text: string
}

export interface Score {
  id: string
  answer_id: string
  points: number
}

export interface CategorySuggestion {
  id: string
  name: string
  created_at: string
}

// Tipo para el estado completo de la sala (usado por el hook realtime)
export interface RoomState {
  room: Room | null
  players: Player[]
  categories: RoomCategory[]
  rounds: Round[]
  answers: Answer[]
  scores: Score[]
}

// Tipo para la sesion del jugador guardada en localStorage
export interface PlayerSession {
  sessionToken: string
  playerId: string
  playerName: string
  organizerToken?: string
}
