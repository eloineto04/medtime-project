/*
  # Adicionar campo username à tabela profiles

  1. Mudanças
    - Adicionar coluna `username` à tabela `profiles`
    - Adicionar índice único para garantir usernames únicos
    - Atualizar dados existentes para gerar username baseado no email

  2. Detalhes
    - `username` (text, unique): Nome de usuário para login
    - Campo obrigatório após atualização dos dados existentes
    - Username será usado para login ao invés de email
*/

-- Adicionar coluna username (nullable inicialmente para permitir atualização)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'username'
  ) THEN
    ALTER TABLE profiles ADD COLUMN username text;
  END IF;
END $$;

-- Criar índice único para username (se não existir)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE tablename = 'profiles' AND indexname = 'profiles_username_key'
  ) THEN
    CREATE UNIQUE INDEX profiles_username_key ON profiles(username);
  END IF;
END $$;

-- Atualizar registros existentes que não têm username
-- Gera username baseado na parte do email antes do @
UPDATE profiles
SET username = LOWER(split_part(email, '@', 1))
WHERE username IS NULL AND email IS NOT NULL;

-- Tornar o campo obrigatório após popular os dados
ALTER TABLE profiles ALTER COLUMN username SET NOT NULL;
