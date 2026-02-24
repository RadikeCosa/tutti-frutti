INSERT INTO category_suggestions (name) VALUES
  ('Nombre'),
  ('Ciudad'),
  ('Animal'),
  ('Fruta'),
  ('Color'),
  ('Pais'),
  ('Comida'),
  ('Profesion'),
  ('Marca'),
  ('Pelicula')
ON CONFLICT (name) DO NOTHING;
