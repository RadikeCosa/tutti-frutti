// Helpers para manejar la sesion del jugador en localStorage
// Cada sala tiene su propia sesion (permite estar en multiples salas)

import type { PlayerSession } from './types'

const SESSION_PREFIX = 'tf_session_'

export function saveSession(roomCode: string, data: PlayerSession): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(`${SESSION_PREFIX}${roomCode}`, JSON.stringify(data))
}

export function getSession(roomCode: string): PlayerSession | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(`${SESSION_PREFIX}${roomCode}`)
  if (!raw) return null
  try {
    return JSON.parse(raw) as PlayerSession
  } catch {
    return null
  }
}

export function clearSession(roomCode: string): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(`${SESSION_PREFIX}${roomCode}`)
}
