CREATE ROLE p6a_pembaca;
CREATE SCHEMA p6a;
CREATE TABLE p6a.contoh (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, jumlah integer);
INSERT INTO p6a.contoh (jumlah) VALUES (7), (11);
ALTER TABLE p6a.contoh ENABLE ROW LEVEL SECURITY;
GRANT USAGE ON SCHEMA p6a TO p6a_pembaca;
GRANT SELECT ON p6a.contoh TO p6a_pembaca;
CREATE POLICY baca ON p6a.contoh FOR SELECT TO p6a_pembaca USING (true);
WITH contoh AS (
  INSERT INTO auth.users (id, email)
  VALUES (gen_random_uuid(), concat('contoh', chr(64), 'example.test')) RETURNING id
)
INSERT INTO auth.identities (user_id, provider_id, provider, identity_data)
SELECT id, id::text, 'email', jsonb_build_object('sub',id) FROM contoh;
