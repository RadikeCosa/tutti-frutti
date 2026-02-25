'use client'

import { useEffect, useState } from 'react'
import { useRoomRealtime } from '@/hooks/use-room-realtime'
import { getSession } from '@/lib/session'
import type { PlayerSession } from '@/lib/types'
import { Lobby } from '@/components/lobby'
import { PlayingRound } from '@/components/playing-round'
import { ScoringRound } from '@/components/scoring-round'
import { RoundResults } from '@/components/round-results'
import { GameFinished } from '@/components/game-finished'

interface GameRoomProps {
  roomId: string
  code: string
}

export function GameRoom({ roomId, code }: GameRoomProps) {
  const [session, setSession] = useState<PlayerSession | null>(null)
  const { room, players, categories, rounds, answers, scores, currentRound, loading, refetch } =
    useRoomRealtime(roomId)

  useEffect(() => {
    const s = getSession(code)
    setSession(s)
  }, [code])

  const isOrganizer = !!session?.organizerToken

  if (loading || !room) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-md animate-fade-in">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-text-secondary">Cargando sala...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="card flex flex-col items-center gap-md text-center">
          <h2 className="font-display text-xl font-bold text-error">Sesion no encontrada</h2>
          <p className="text-text-secondary">Parece que no te uniste a esta sala desde este dispositivo.</p>
          <a href="/" className="btn btn-primary px-6 py-2">Volver al inicio</a>
        </div>
      </div>
    )
  }

  const sharedProps = {
    room,
    players,
    categories,
    rounds,
    answers,
    scores,
    currentRound,
    session,
    isOrganizer,
    roomId,
    code,
    refetch,
  }

  return (
    <div className="min-h-screen bg-background">
      {room.status === 'lobby' && <Lobby {...sharedProps} />}
      {room.status === 'playing' && <PlayingRound {...sharedProps} />}
      {room.status === 'scoring' && <ScoringRound {...sharedProps} />}
      {room.status === 'round_results' && <RoundResults {...sharedProps} />}
      {room.status === 'finished' && <GameFinished {...sharedProps} />}
    </div>
  )
}
