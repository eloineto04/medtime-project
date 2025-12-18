/*
  # Criar schema do MedTime
  
  1. Novas Tabelas
    - `profiles`
      - `id` (uuid, FK para auth.users)
      - `email` (text)
      - `full_name` (text)
      - `user_type` (text: 'patient' ou 'caregiver')
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `caregiver_patient_links`
      - `id` (uuid, PK)
      - `caregiver_id` (uuid, FK para profiles)
      - `patient_id` (uuid, FK para profiles)
      - `created_at` (timestamp)
    
    - `medications`
      - `id` (uuid, PK)
      - `patient_id` (uuid, FK para profiles)
      - `name` (text)
      - `type` (text: 'pill' ou 'liquid')
      - `quantity` (numeric)
      - `unit` (text: 'capsules' ou 'ml')
      - `times` (jsonb array de horários)
      - `notes` (text, opcional)
      - `active` (boolean)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `medication_logs`
      - `id` (uuid, PK)
      - `medication_id` (uuid, FK para medications)
      - `patient_id` (uuid, FK para profiles)
      - `scheduled_time` (timestamp)
      - `taken_at` (timestamp, nullable)
      - `status` (text: 'pending', 'taken', 'missed')
      - `notes` (text, opcional)
      - `created_at` (timestamp)
  
  2. Segurança
    - Habilitar RLS em todas as tabelas
    - Políticas para pacientes visualizarem seus próprios dados
    - Políticas para cuidadores visualizarem dados dos pacientes vinculados
*/

-- Tabela de perfis de usuários
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  user_type text NOT NULL CHECK (user_type IN ('patient', 'caregiver')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Tabela de vínculos cuidador-paciente
CREATE TABLE IF NOT EXISTS caregiver_patient_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  caregiver_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(caregiver_id, patient_id)
);

ALTER TABLE caregiver_patient_links ENABLE ROW LEVEL SECURITY;

-- Tabela de medicamentos
CREATE TABLE IF NOT EXISTS medications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('pill', 'liquid')),
  quantity numeric NOT NULL,
  unit text NOT NULL CHECK (unit IN ('capsules', 'ml')),
  times jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE medications ENABLE ROW LEVEL SECURITY;

-- Tabela de logs de medicação
CREATE TABLE IF NOT EXISTS medication_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medication_id uuid NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  scheduled_time timestamptz NOT NULL,
  taken_at timestamptz,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'taken', 'missed')),
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE medication_logs ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Políticas RLS para caregiver_patient_links
CREATE POLICY "Caregivers can view own links"
  ON caregiver_patient_links FOR SELECT
  TO authenticated
  USING (auth.uid() = caregiver_id);

CREATE POLICY "Patients can view links to them"
  ON caregiver_patient_links FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "Caregivers can create links"
  ON caregiver_patient_links FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = caregiver_id);

CREATE POLICY "Caregivers can delete own links"
  ON caregiver_patient_links FOR DELETE
  TO authenticated
  USING (auth.uid() = caregiver_id);

-- Políticas RLS para medications
CREATE POLICY "Patients can view own medications"
  ON medications FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "Caregivers can view linked patients medications"
  ON medications FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medications.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  );

CREATE POLICY "Patients can insert own medications"
  ON medications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Caregivers can insert medications for linked patients"
  ON medications FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medications.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  );

CREATE POLICY "Patients can update own medications"
  ON medications FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Caregivers can update medications for linked patients"
  ON medications FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medications.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medications.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  );

-- Políticas RLS para medication_logs
CREATE POLICY "Patients can view own logs"
  ON medication_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = patient_id);

CREATE POLICY "Caregivers can view logs of linked patients"
  ON medication_logs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medication_logs.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  );

CREATE POLICY "Patients can insert own logs"
  ON medication_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Caregivers can insert logs for linked patients"
  ON medication_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medication_logs.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  );

CREATE POLICY "Patients can update own logs"
  ON medication_logs FOR UPDATE
  TO authenticated
  USING (auth.uid() = patient_id)
  WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Caregivers can update logs for linked patients"
  ON medication_logs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medication_logs.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = medication_logs.patient_id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  );

-- Função para buscar perfil por email
CREATE OR REPLACE FUNCTION get_profile_by_email(user_email text)
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  user_type text
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT p.id, p.email, p.full_name, p.user_type
  FROM profiles p
  WHERE p.email = user_email;
END;
$$;