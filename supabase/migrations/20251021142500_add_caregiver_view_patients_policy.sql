/*
  # Adicionar política para cuidadores visualizarem pacientes vinculados

  1. Mudanças
    - Adicionar política RLS para permitir que cuidadores vejam perfis dos pacientes vinculados
    - Isso é necessário para que a tela de seleção de pacientes funcione corretamente

  2. Segurança
    - A política verifica se existe um vínculo ativo entre o cuidador e o paciente
    - Mantém a segurança garantindo que apenas cuidadores vinculados possam ver os pacientes
*/

-- Política para cuidadores visualizarem pacientes vinculados
CREATE POLICY "Caregivers can view linked patients"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM caregiver_patient_links
      WHERE caregiver_patient_links.patient_id = profiles.id
      AND caregiver_patient_links.caregiver_id = auth.uid()
    )
  );
