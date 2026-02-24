-- Sugerencias globales de categorias
CREATE TABLE category_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Salas de juego
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'lobby',
  organizer_token TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Jugadores en una sala
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  session_token TEXT NOT NULL,
  is_organizer BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Categorias de una sala (5 por sala)
CREATE TABLE room_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position BETWEEN 1 AND 5),
  UNIQUE(room_id, position)
);

-- Rondas
CREATE TABLE rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL,
  letter CHAR(1) NOT NULL,
  status TEXT NOT NULL DEFAULT 'playing',
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(room_id, round_number)
);

-- Respuestas de jugadores
CREATE TABLE answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_id UUID NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES room_categories(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL DEFAULT '',
  UNIQUE(round_id, player_id, category_id)
);

-- Puntuaciones (organizador asigna)
CREATE TABLE scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  answer_id UUID NOT NULL UNIQUE REFERENCES answers(id) ON DELETE CASCADE,
  points INTEGER NOT NULL CHECK (points BETWEEN 0 AND 10)
);
