-- Habilitar RLS en todas las tablas
ALTER TABLE category_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE scores ENABLE ROW LEVEL SECURITY;

-- Politicas SELECT permisivas (necesarias para Realtime y lecturas)
CREATE POLICY "allow_select" ON category_suggestions FOR SELECT USING (true);
CREATE POLICY "allow_select" ON rooms FOR SELECT USING (true);
CREATE POLICY "allow_select" ON players FOR SELECT USING (true);
CREATE POLICY "allow_select" ON room_categories FOR SELECT USING (true);
CREATE POLICY "allow_select" ON rounds FOR SELECT USING (true);
CREATE POLICY "allow_select" ON answers FOR SELECT USING (true);
CREATE POLICY "allow_select" ON scores FOR SELECT USING (true);

-- Politicas INSERT permisivas (Server Actions validan permisos)
CREATE POLICY "allow_insert" ON category_suggestions FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_insert" ON rooms FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_insert" ON players FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_insert" ON room_categories FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_insert" ON rounds FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_insert" ON answers FOR INSERT WITH CHECK (true);
CREATE POLICY "allow_insert" ON scores FOR INSERT WITH CHECK (true);

-- Politicas UPDATE permisivas
CREATE POLICY "allow_update" ON rooms FOR UPDATE USING (true);
CREATE POLICY "allow_update" ON rounds FOR UPDATE USING (true);
CREATE POLICY "allow_update" ON answers FOR UPDATE USING (true);
CREATE POLICY "allow_update" ON scores FOR UPDATE USING (true);

-- Politicas DELETE
CREATE POLICY "allow_delete" ON category_suggestions FOR DELETE USING (true);
CREATE POLICY "allow_delete" ON room_categories FOR DELETE USING (true);
