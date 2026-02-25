'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createRoom, joinRoom } from '@/app/actions'
import { saveSession } from '@/lib/session'

type Mode = 'menu' | 'create' | 'join'

export function HomeScreen() {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('menu')
  const [name, setName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!name.trim()) {
      setError('Ingresa tu nombre')
      return
    }
    setLoading(true)
    setError('')

    const result = await createRoom(name.trim())

    if ('error' in result && result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    if ('roomCode' in result) {
      saveSession(result.roomCode, {
        sessionToken: result.sessionToken,
        playerId: result.playerId,
        playerName: result.playerName,
        organizerToken: result.organizerToken,
      })
      router.push(`/room/${result.roomCode}`)
    }
  }

  async function handleJoin() {
    if (!name.trim()) {
      setError('Ingresa tu nombre')
      return
    }
    if (!roomCode.trim()) {
      setError('Ingresa el codigo de sala')
      return
    }
    setLoading(true)
    setError('')

    const result = await joinRoom(roomCode.trim(), name.trim())

    if ('error' in result && result.error) {
      setError(result.error)
      setLoading(false)
      return
    }

    if ('roomCode' in result) {
      saveSession(result.roomCode, {
        sessionToken: result.sessionToken,
        playerId: result.playerId,
        playerName: result.playerName,
      })
      router.push(`/room/${result.roomCode}`)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <main className="flex w-full max-w-sm flex-col items-center gap-xl animate-fade-in">
        <div className="flex flex-col items-center gap-sm">
          <h1 className="font-display text-5xl font-extrabold text-primary text-balance text-center">
            Tutti Frutti
          </h1>
          <p className="text-text-secondary text-sm">El clasico juego de palabras</p>
        </div>

        {mode === 'menu' && (
          <div className="flex w-full flex-col gap-md animate-scale-in">
            <button
              onClick={() => setMode('create')}
              className="btn btn-primary w-full py-3 text-lg"
            >
              Crear Sala
            </button>
            <button
              onClick={() => setMode('join')}
              className="btn btn-outline w-full py-3 text-lg"
            >
              Unirse a Sala
            </button>
          </div>
        )}

        {mode === 'create' && (
          <div className="card w-full flex flex-col gap-md animate-slide-up">
            <h2 className="font-display text-xl font-bold text-text-primary">Crear nueva sala</h2>
            <input
              type="text"
              className="input"
              placeholder="Tu nombre"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
            {error && <p className="text-error text-sm">{error}</p>}
            <button
              onClick={handleCreate}
              disabled={loading}
              className="btn btn-primary w-full py-3"
            >
              {loading ? 'Creando...' : 'Crear Sala'}
            </button>
            <button
              onClick={() => { setMode('menu'); setError('') }}
              className="btn btn-outline w-full py-2 text-sm"
            >
              Volver
            </button>
          </div>
        )}

        {mode === 'join' && (
          <div className="card w-full flex flex-col gap-md animate-slide-up">
            <h2 className="font-display text-xl font-bold text-text-primary">Unirse a sala</h2>
            <input
              type="text"
              className="input"
              placeholder="Tu nombre"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoFocus
            />
            <input
              type="text"
              className="input uppercase tracking-widest text-center font-mono text-lg"
              placeholder="CODIGO"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={6}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            />
            {error && <p className="text-error text-sm">{error}</p>}
            <button
              onClick={handleJoin}
              disabled={loading}
              className="btn btn-primary w-full py-3"
            >
              {loading ? 'Uniendose...' : 'Unirse'}
            </button>
            <button
              onClick={() => { setMode('menu'); setError('') }}
              className="btn btn-outline w-full py-2 text-sm"
            >
              Volver
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
