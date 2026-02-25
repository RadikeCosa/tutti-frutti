'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createBrowserSupabaseClient } from '@/lib/supabase/client'
import type { RoomState, Room, Player, RoomCategory, Round, Answer, Score } from '@/lib/types'
import type { RealtimeChannel } from '@supabase/supabase-js'

const EMPTY_STATE: RoomState = {
  room: null,
  players: [],
  categories: [],
  rounds: [],
  answers: [],
  scores: [],
}

export function useRoomRealtime(roomId: string | null) {
  const [state, setState] = useState<RoomState>(EMPTY_STATE)
  const [loading, setLoading] = useState(true)
  const channelRef = useRef<RealtimeChannel | null>(null)

  const fetchAll = useCallback(async () => {
    if (!roomId) return
    const supabase = createBrowserSupabaseClient()

    const [roomRes, playersRes, catsRes, roundsRes, answersRes, scoresRes] = await Promise.all([
      supabase.from('rooms').select('*').eq('id', roomId).single(),
      supabase.from('players').select('*').eq('room_id', roomId).order('created_at'),
      supabase.from('room_categories').select('*').eq('room_id', roomId).order('position'),
      supabase.from('rounds').select('*').eq('room_id', roomId).order('round_number'),
      supabase
        .from('answers')
        .select('*')
        .in(
          'round_id',
          (await supabase.from('rounds').select('id').eq('room_id', roomId)).data?.map(r => r.id) || []
        ),
      supabase
        .from('scores')
        .select('*')
        .in(
          'answer_id',
          (
            await supabase
              .from('answers')
              .select('id')
              .in(
                'round_id',
                (await supabase.from('rounds').select('id').eq('room_id', roomId)).data?.map(r => r.id) || []
              )
          ).data?.map(a => a.id) || []
        ),
    ])

    setState({
      room: (roomRes.data as Room) || null,
      players: (playersRes.data as Player[]) || [],
      categories: (catsRes.data as RoomCategory[]) || [],
      rounds: (roundsRes.data as Round[]) || [],
      answers: (answersRes.data as Answer[]) || [],
      scores: (scoresRes.data as Score[]) || [],
    })
    setLoading(false)
  }, [roomId])

  // Refetch helper exposed so components can force a refresh
  const refetch = useCallback(() => {
    fetchAll()
  }, [fetchAll])

  useEffect(() => {
    if (!roomId) return

    fetchAll()

    const supabase = createBrowserSupabaseClient()

    // Subscribe to realtime changes
    const channel = supabase
      .channel(`room-${roomId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` }, (payload) => {
        if (payload.eventType === 'UPDATE') {
          setState(prev => ({ ...prev, room: payload.new as Room }))
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `room_id=eq.${roomId}` }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setState(prev => ({
            ...prev,
            players: [...prev.players.filter(p => p.id !== (payload.new as Player).id), payload.new as Player],
          }))
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_categories', filter: `room_id=eq.${roomId}` }, () => {
        // Refetch categories on any change
        fetchAll()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rounds', filter: `room_id=eq.${roomId}` }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setState(prev => ({
            ...prev,
            rounds: [...prev.rounds, payload.new as Round],
          }))
          // Also refetch answers for the new round
          fetchAll()
        } else if (payload.eventType === 'UPDATE') {
          setState(prev => ({
            ...prev,
            rounds: prev.rounds.map(r => r.id === (payload.new as Round).id ? payload.new as Round : r),
          }))
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'answers' }, () => {
        // Refetch all answers when any change happens
        fetchAll()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scores' }, () => {
        // Refetch all scores when any change happens
        fetchAll()
      })
      .subscribe()

    channelRef.current = channel

    return () => {
      channel.unsubscribe()
    }
  }, [roomId, fetchAll])

  const currentRound = state.rounds.length > 0 ? state.rounds[state.rounds.length - 1] : null

  return {
    ...state,
    currentRound,
    loading,
    refetch,
  }
}
