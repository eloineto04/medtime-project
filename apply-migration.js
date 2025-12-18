// Script para aplicar migration manualmente
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Erro: Variáveis de ambiente do Supabase não encontradas');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  const migrationPath = path.join(__dirname, 'supabase/migrations/20251021142500_add_caregiver_view_patients_policy.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  console.log('Aplicando migration...');
  console.log(sql);

  // Nota: Isso requer permissões de admin
  // A migration precisa ser aplicada via Supabase Dashboard ou CLI
  console.log('\n\nIMPORTANTE: Esta migration precisa ser aplicada manualmente no Supabase Dashboard.');
  console.log('Vá para: https://dsudwyugrexdbmcnkzrp.supabase.co/project/_/sql');
  console.log('E execute o SQL acima.');
}

applyMigration();
