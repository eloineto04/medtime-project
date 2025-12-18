export type UserType = 'patient' | 'caregiver';
export type MedicationType = 'pill' | 'liquid';
export type MedicationUnit = 'capsules' | 'ml';
export type LogStatus = 'pending' | 'taken' | 'missed';

export interface Profile {
  id: string;
  email: string;
  username: string;
  full_name: string;
  user_type: UserType;
  created_at: string;
  updated_at: string;
}

export interface CaregiverPatientLink {
  id: string;
  caregiver_id: string;
  patient_id: string;
  created_at: string;
}

export interface Medication {
  id: string;
  patient_id: string;
  name: string;
  type: MedicationType;
  quantity: number;
  unit: MedicationUnit;
  times: string[];
  notes?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicationLog {
  id: string;
  medication_id: string;
  patient_id: string;
  scheduled_time: string;
  taken_at?: string;
  status: LogStatus;
  notes?: string;
  created_at: string;
}

export interface PatientWithProfile extends Profile {
  user_type: 'patient';
}
