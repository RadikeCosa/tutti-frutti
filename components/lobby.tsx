'use client'

import { useState, useEffect, useCallback } from 'react'
import type { GamePhaseProps } from '@/lib/game-props'
import { setCategories, fetchSuggestions, deleteSuggestion, startRound } from '@/app/actions'
import type { CategorySuggestion } from '@/lib/types'

export function Lobby({ room, players, categories, session, isOrganizer, roomId, code, refetch }: GamePhaseProps) {
  const [localCats, setLocalCats] = useState<string[]>(['', '', '', '', ''])
  const [suggestions, setSuggestions] = useState<CategorySuggestion[]>([])
  const [saving, setSaving] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [catsSaved, setCatsSaved] = useState(false)

  // Load suggestions
  const loadSuggestions = useCallback(async () => {
    const res = await fetchSuggestions()
    if (res.suggestions) setSuggestions(res.suggestions)
  }, [])

  useEffect(() => {
    loadSuggestions()
  }, [loadSuggestions])

  // Sync categories from server to local state
  useEffect(() => {
    if (categories.length === 5) {
      setLocalCats(categories.sort((a, b) => a.position - b.position).map(c => c.name))
      setCatsSaved(true)
    }
  }, [categories])

  async function handleSaveCategories() {
    const filled = localCats.filter(c => c.trim())
    if (filled.length !== 5) {
      setError('Completa las 5 categorias')
      return
    }
    setSaving(true)
    setError('')
    const res = await setCategories(roomId, session.organizerToken!, localCats)
    if (res.error) {
      setError(res.error)
    } else {
      setCatsSaved(true)
      await loadSuggestions()
      refetch()
    }
    setSaving(false)
  }

  async function handleDeleteSuggestion(id: string) {
    await deleteSuggestion(id)
    setSuggestions(prev => prev.filter(s => s.id !== id))
  }

  async function handleStart() {
    setStarting(true)
    setError('')
    const res = await startRound(roomId, session.organizerToken!)
    if (res.error) {
      setError(res.error)
      setStarting(false)
    }
    // The realtime subscription will update the UI
  }

  function handleCopyCode() {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function applySuggestion(index: number, name: string) {
    const newCats = [...localCats]
    newCats[index] = name
    setLocalCats(newCats)
    setCatsSaved(false)
  }

  const canStart = catsSaved && players.length >= 2

  return (
    <div className="flex min-h-screen flex-col items-center px-4 py-8 gap-lg">
      {/* Header */}
      <div className="flex flex-col items-center gap-sm">
        <h1 className="font-display text-3xl font-bold text-primary">Sala de Espera</h1>
        <button
          onClick={handleCopyCode}
          className="flex items-center gap-sm rounded-xl bg-background-tertiary px-4 py-2 transition-all hover:bg-primary-light"
        >
          <span className="font-mono text-2xl font-bold tracking-[0.3em] text-text-primary">{code}</span>
          <span className="text-xs text-text-secondary">
            {copied ? 'Copiado!' : 'Copiar'}
          </span>
        </button>
      </div>

      <div className="flex w-full max-w-2xl flex-col gap-lg lg:flex-row">
        {/* Left: Categories (organizer) or category list (players) */}
        <div className="flex-1">
          <div className="card flex flex-col gap-md">
            <h3 className="font-display text-lg font-bold text-text-primary">Categorias</h3>

            {isOrganizer ? (
              <>
                <div className="flex flex-col gap-sm">
                  {localCats.map((cat, i) => (
                    <div key={i} className="flex items-center gap-sm">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-text-inverse">
                        {i + 1}
                      </span>
                      <input
                        type="text"
                        className="input"
                        placeholder={`Categoria ${i + 1}`}
                        value={cat}
                        onChange={(e) => {
                          const newCats = [...localCats]
                          newCats[i] = e.target.value
                          setLocalCats(newCats)
                          setCatsSaved(false)
                        }}
                        maxLength={30}
                      />
                    </div>
                  ))}
                </div>

                {/* Suggestions */}
                {suggestions.length > 0 && (
                  <div className="flex flex-col gap-xs">
                    <p className="text-xs font-medium text-text-secondary">Sugerencias (click para usar, X para borrar):</p>
                    <div className="flex flex-wrap gap-xs">
                      {suggestions.map(s => (
                        <span key={s.id} className="group flex items-center gap-1 badge badge-info cursor-pointer hover:opacity-80">
                          <span
                            onClick={() => {
                              const emptyIdx = localCats.findIndex(c => !c.trim())
                              if (emptyIdx !== -1) applySuggestion(emptyIdx, s.name)
                            }}
                          >
                            {s.name}
                          </span>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeleteSuggestion(s.id) }}
                            className="ml-1 text-xs opacity-50 hover:opacity-100 hover:text-error"
                            aria-label={`Eliminar sugerencia ${s.name}`}
                          >
                            x
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={handleSaveCategories}
                  disabled={saving}
                  className="btn btn-secondary w-full py-2"
                >
                  {saving ? 'Guardando...' : catsSaved ? 'Categorias Guardadas' : 'Guardar Categorias'}
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-sm">
                {categories.length === 0 ? (
                  <p className="text-text-tertiary text-sm">El organizador esta eligiendo las categorias...</p>
                ) : (
                  categories.sort((a, b) => a.position - b.position).map((cat, i) => (
                    <div key={cat.id} className="flex items-center gap-sm">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-text-inverse">
                        {i + 1}
                      </span>
                      <span className="text-text-primary font-medium">{cat.name}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Players */}
        <div className="w-full lg:w-64">
          <div className="card flex flex-col gap-md">
            <h3 className="font-display text-lg font-bold text-text-primary">
              Jugadores ({players.length})
            </h3>
            <div className="flex flex-col gap-xs">
              {players.map(p => (
                <div
                  key={p.id}
                  className="flex items-center gap-sm rounded-lg bg-background-secondary px-3 py-2"
                >
                  <span className="h-2 w-2 rounded-full bg-success" />
                  <span className="text-text-primary font-medium">{p.name}</span>
                  {p.is_organizer && (
                    <span className="badge badge-warning text-[10px] ml-auto">Organizador</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      {error && <p className="text-error text-sm">{error}</p>}

      {isOrganizer && (
        <div className="flex flex-col items-center gap-sm">
          <button
            onClick={handleStart}
            disabled={!canStart || starting}
            className="btn btn-primary px-8 py-3 text-lg"
          >
            {starting ? 'Iniciando...' : 'Comenzar Ronda'}
          </button>
          {!canStart && (
            <p className="text-text-tertiary text-xs text-center">
              {!catsSaved ? 'Guarda las 5 categorias primero' : 'Necesitas al menos 2 jugadores'}
            </p>
          )}
        </div>
      )}

      {!isOrganizer && (
        <p className="text-text-secondary text-sm animate-fade-in">
          Esperando a que el organizador inicie la ronda...
        </p>
      )}
    </div>
  )
}
