'use server'

import { createServerActionClient } from '@/lib/supabase/server'

// ==================== HELPERS ====================

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' // sin I, O, 0, 1 para evitar confusion
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

function generateToken(): string {
  return crypto.randomUUID()
}

const VALID_LETTERS = 'ABCDEFGHIJLMNOPRSTUVYZ'.split('') // sin K, Q, W, X, Ñ

function randomLetter(): string {
  return VALID_LETTERS[Math.floor(Math.random() * VALID_LETTERS.length)]
}

async function validateOrganizer(supabase: Awaited<ReturnType<typeof createServerActionClient>>, roomId: string, organizerToken: string) {
  const { data: room } = await supabase
    .from('rooms')
    .select('id, organizer_token')
    .eq('id', roomId)
    .single()

  if (!room || room.organizer_token !== organizerToken) {
    throw new Error('No autorizado')
  }
  return room
}

// ==================== ACTIONS ====================

export async function createRoom(organizerName: string) {
  const supabase = await createServerActionClient()
  const code = generateCode()
  const organizerToken = generateToken()
  const sessionToken = generateToken()

  // Crear sala
  const { data: room, error: roomErr } = await supabase
    .from('rooms')
    .insert({ code, organizer_token: organizerToken })
    .select()
    .single()

  if (roomErr || !room) {
    return { error: roomErr?.message || 'Error al crear sala' }
  }

  // Crear jugador organizador
  const { data: player, error: playerErr } = await supabase
    .from('players')
    .insert({
      room_id: room.id,
      name: organizerName.trim(),
      session_token: sessionToken,
      is_organizer: true,
    })
    .select()
    .single()

  if (playerErr || !player) {
    return { error: playerErr?.message || 'Error al crear jugador' }
  }

  return {
    roomCode: room.code,
    roomId: room.id,
    organizerToken,
    sessionToken,
    playerId: player.id,
    playerName: player.name,
  }
}

export async function joinRoom(roomCode: string, playerName: string) {
  const supabase = await createServerActionClient()
  const sessionToken = generateToken()

  // Buscar sala
  const { data: room } = await supabase
    .from('rooms')
    .select('id, status')
    .eq('code', roomCode.toUpperCase().trim())
    .single()

  if (!room) {
    return { error: 'Sala no encontrada' }
  }

  if (room.status !== 'lobby') {
    return { error: 'La partida ya comenzo' }
  }

  // Verificar nombre duplicado
  const { data: existing } = await supabase
    .from('players')
    .select('id')
    .eq('room_id', room.id)
    .eq('name', playerName.trim())
    .single()

  if (existing) {
    return { error: 'Ya hay un jugador con ese nombre' }
  }

  // Crear jugador
  const { data: player, error: playerErr } = await supabase
    .from('players')
    .insert({
      room_id: room.id,
      name: playerName.trim(),
      session_token: sessionToken,
      is_organizer: false,
    })
    .select()
    .single()

  if (playerErr || !player) {
    return { error: playerErr?.message || 'Error al unirse' }
  }

  return {
    roomCode: roomCode.toUpperCase().trim(),
    roomId: room.id,
    sessionToken,
    playerId: player.id,
    playerName: player.name,
  }
}

export async function setCategories(roomId: string, organizerToken: string, categories: string[]) {
  const supabase = await createServerActionClient()
  await validateOrganizer(supabase, roomId, organizerToken)

  if (categories.length !== 5) {
    return { error: 'Se necesitan exactamente 5 categorias' }
  }

  // Borrar categorias existentes de esta sala
  await supabase.from('room_categories').delete().eq('room_id', roomId)

  // Insertar nuevas
  const rows = categories.map((name, i) => ({
    room_id: roomId,
    name: name.trim(),
    position: i + 1,
  }))

  const { error } = await supabase.from('room_categories').insert(rows)
  if (error) return { error: error.message }

  // Guardar cada una como sugerencia global
  for (const cat of categories) {
    await supabase
      .from('category_suggestions')
      .insert({ name: cat.trim() })
      .select()
      // ON CONFLICT DO NOTHING - si ya existe, no falla por el UNIQUE
  }

  return { success: true }
}

export async function fetchSuggestions() {
  const supabase = await createServerActionClient()
  const { data, error } = await supabase
    .from('category_suggestions')
    .select('*')
    .order('name')

  if (error) return { error: error.message, suggestions: [] }
  return { suggestions: data || [] }
}

export async function deleteSuggestion(suggestionId: string) {
  const supabase = await createServerActionClient()
  const { error } = await supabase
    .from('category_suggestions')
    .delete()
    .eq('id', suggestionId)

  if (error) return { error: error.message }
  return { success: true }
}

export async function startRound(roomId: string, organizerToken: string) {
  const supabase = await createServerActionClient()
  await validateOrganizer(supabase, roomId, organizerToken)

  // Obtener ultimo round_number
  const { data: rounds } = await supabase
    .from('rounds')
    .select('round_number')
    .eq('room_id', roomId)
    .order('round_number', { ascending: false })
    .limit(1)

  const nextNumber = (rounds?.[0]?.round_number ?? 0) + 1
  const letter = randomLetter()

  // Crear ronda
  const { data: round, error: roundErr } = await supabase
    .from('rounds')
    .insert({
      room_id: roomId,
      round_number: nextNumber,
      letter,
      status: 'playing',
    })
    .select()
    .single()

  if (roundErr || !round) {
    return { error: roundErr?.message || 'Error al crear ronda' }
  }

  // Cambiar estado de sala
  await supabase.from('rooms').update({ status: 'playing' }).eq('id', roomId)

  // Crear filas de answers vacias para todos los jugadores x categorias
  const { data: players } = await supabase
    .from('players')
    .select('id')
    .eq('room_id', roomId)

  const { data: categories } = await supabase
    .from('room_categories')
    .select('id')
    .eq('room_id', roomId)

  if (players && categories) {
    const answerRows = players.flatMap(p =>
      categories.map(c => ({
        round_id: round.id,
        player_id: p.id,
        category_id: c.id,
        answer_text: '',
      }))
    )
    await supabase.from('answers').insert(answerRows)
  }

  return { roundId: round.id, letter: round.letter, roundNumber: nextNumber }
}

export async function skipLetter(roomId: string, organizerToken: string, roundId: string) {
  const supabase = await createServerActionClient()
  await validateOrganizer(supabase, roomId, organizerToken)

  const newLetter = randomLetter()
  const { error } = await supabase
    .from('rounds')
    .update({ letter: newLetter })
    .eq('id', roundId)

  if (error) return { error: error.message }
  return { letter: newLetter }
}

export async function endRound(roomId: string, organizerToken: string, roundId: string) {
  const supabase = await createServerActionClient()
  await validateOrganizer(supabase, roomId, organizerToken)

  await supabase.from('rounds').update({ status: 'scoring' }).eq('id', roundId)
  await supabase.from('rooms').update({ status: 'scoring' }).eq('id', roomId)

  return { success: true }
}

export async function submitAnswers(
  roundId: string,
  playerId: string,
  sessionToken: string,
  answers: { categoryId: string; text: string }[]
) {
  const supabase = await createServerActionClient()

  // Validar jugador
  const { data: player } = await supabase
    .from('players')
    .select('id, session_token')
    .eq('id', playerId)
    .single()

  if (!player || player.session_token !== sessionToken) {
    return { error: 'No autorizado' }
  }

  // Actualizar respuestas
  for (const ans of answers) {
    await supabase
      .from('answers')
      .update({ answer_text: ans.text.trim() })
      .eq('round_id', roundId)
      .eq('player_id', playerId)
      .eq('category_id', ans.categoryId)
  }

  return { success: true }
}

export async function submitScores(
  roomId: string,
  organizerToken: string,
  roundId: string,
  scores: { answerId: string; points: number }[]
) {
  const supabase = await createServerActionClient()
  await validateOrganizer(supabase, roomId, organizerToken)

  // Upsert scores
  for (const s of scores) {
    // Try update first, then insert
    const { data: existing } = await supabase
      .from('scores')
      .select('id')
      .eq('answer_id', s.answerId)
      .single()

    if (existing) {
      await supabase
        .from('scores')
        .update({ points: s.points })
        .eq('answer_id', s.answerId)
    } else {
      await supabase
        .from('scores')
        .insert({ answer_id: s.answerId, points: s.points })
    }
  }

  // Cambiar estados
  await supabase.from('rounds').update({ status: 'finished' }).eq('id', roundId)
  await supabase.from('rooms').update({ status: 'round_results' }).eq('id', roomId)

  return { success: true }
}

export async function nextRound(roomId: string, organizerToken: string) {
  // startRound ya maneja todo: incrementa round_number, genera letra, cambia status
  return startRound(roomId, organizerToken)
}

export async function endGame(roomId: string, organizerToken: string) {
  const supabase = await createServerActionClient()
  await validateOrganizer(supabase, roomId, organizerToken)

  await supabase.from('rooms').update({ status: 'finished' }).eq('id', roomId)

  return { success: true }
}

export async function getRoomByCode(code: string) {
  const supabase = await createServerActionClient()
  const { data } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', code.toUpperCase().trim())
    .single()

  return data
}
