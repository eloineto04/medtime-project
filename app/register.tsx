import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Pill, Droplets, Clock, Plus, X, ArrowLeft } from 'lucide-react-native';

export default function RegisterMedicationScreen() {
  const router = useRouter();
  const { user, profile, selectedPatientId } = useAuth();
  const [name, setName] = useState('');
  const [type, setType] = useState<'pill' | 'liquid'>('pill');
  const [quantity, setQuantity] = useState('');
  const [times, setTimes] = useState<string[]>(['']);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{
    name?: string;
    quantity?: string;
    times?: string;
    general?: string;
  }>({});

  const currentPatientId = profile?.user_type === 'caregiver' ? selectedPatientId : user?.id;

  useEffect(() => {
    if (profile?.user_type === 'caregiver' && !selectedPatientId) {
      Alert.alert('Atenção', 'Selecione um paciente primeiro');
      router.back();
    }
  }, [profile, selectedPatientId]);

  const handleAddTime = () => {
    setTimes([...times, '']);
  };

  const handleRemoveTime = (index: number) => {
    setTimes(times.filter((_, i) => i !== index));
  };

  const handleTimeChange = (index: number, value: string) => {
    const newTimes = [...times];
    newTimes[index] = value;
    setTimes(newTimes);
    if (errors.times) {
      setErrors({ ...errors, times: undefined });
    }
  };

  const handleSubmit = async () => {
    const newErrors: typeof errors = {};

    if (!name.trim()) {
      newErrors.name = 'Digite o nome do medicamento';
    }

    if (!quantity || parseFloat(quantity) <= 0) {
      newErrors.quantity = 'Digite uma quantidade válida';
    }

    const validTimes = times.filter((t) => t.trim() !== '');
    if (validTimes.length === 0) {
      newErrors.times = 'Adicione pelo menos um horário válido';
    }

    if (!currentPatientId) {
      newErrors.general = 'Paciente não identificado';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});

    setLoading(true);

    const { data: medication, error: medError } = await supabase
      .from('medications')
      .insert([
        {
          patient_id: currentPatientId,
          name: name.trim(),
          type,
          quantity: parseFloat(quantity),
          unit: type === 'pill' ? 'capsules' : 'ml',
          times: validTimes,
          notes: notes.trim() || null,
        },
      ])
      .select()
      .single();

    if (medError) {
      setLoading(false);
      setErrors({ general: 'Erro ao cadastrar medicamento. Tente novamente.' });
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const logs = validTimes.map((time) => {
      const [hours, minutes] = time.split(':').map(Number);
      const scheduledTime = new Date(today);
      scheduledTime.setHours(hours, minutes, 0, 0);

      return {
        medication_id: medication.id,
        patient_id: currentPatientId,
        scheduled_time: scheduledTime.toISOString(),
        status: 'pending' as const,
      };
    });

    const { error: logsError } = await supabase
      .from('medication_logs')
      .insert(logs);

    setLoading(false);

    if (logsError) {
      console.warn('Erro ao criar logs:', logsError);
    }

    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#ffffff" />
        </Pressable>
        <Text style={styles.title}>Adicionar Medicamento</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {errors.general && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{errors.general}</Text>
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Nome do Medicamento</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            placeholder="Ex: Paracetamol"
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (errors.name) setErrors({ ...errors, name: undefined });
            }}
          />
          {errors.name && (
            <Text style={styles.errorTextSmall}>{errors.name}</Text>
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tipo</Text>
          <View style={styles.typeContainer}>
            <Pressable
              style={[
                styles.typeButton,
                type === 'pill' && styles.typeButtonActive,
              ]}
              onPress={() => setType('pill')}
            >
              <Pill size={24} color={type === 'pill' ? '#ffffff' : '#64748b'} />
              <Text
                style={[
                  styles.typeText,
                  type === 'pill' && styles.typeTextActive,
                ]}
              >
                Comprimido
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.typeButton,
                type === 'liquid' && styles.typeButtonActive,
              ]}
              onPress={() => setType('liquid')}
            >
              <Droplets size={24} color={type === 'liquid' ? '#ffffff' : '#64748b'} />
              <Text
                style={[
                  styles.typeText,
                  type === 'liquid' && styles.typeTextActive,
                ]}
              >
                Líquido
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            Quantidade ({type === 'pill' ? 'cápsulas' : 'ml'})
          </Text>
          <TextInput
            style={[styles.input, errors.quantity && styles.inputError]}
            placeholder={type === 'pill' ? 'Ex: 2' : 'Ex: 10'}
            value={quantity}
            onChangeText={(text) => {
              setQuantity(text);
              if (errors.quantity) setErrors({ ...errors, quantity: undefined });
            }}
            keyboardType="decimal-pad"
          />
          {errors.quantity && (
            <Text style={styles.errorTextSmall}>{errors.quantity}</Text>
          )}
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Horários</Text>
            <Pressable onPress={handleAddTime} style={styles.addTimeButton}>
              <Plus size={20} color="#0ea5e9" />
              <Text style={styles.addTimeText}>Adicionar</Text>
            </Pressable>
          </View>

          {times.map((time, index) => (
            <View key={index} style={styles.timeRow}>
              <Clock size={20} color="#64748b" style={styles.timeIcon} />
              <TextInput
                style={[styles.timeInput, errors.times && styles.inputError]}
                placeholder="HH:MM (Ex: 08:00)"
                value={time}
                onChangeText={(value) => handleTimeChange(index, value)}
                keyboardType="numbers-and-punctuation"
              />
              {times.length > 1 && (
                <Pressable
                  onPress={() => handleRemoveTime(index)}
                  style={styles.removeTimeButton}
                >
                  <X size={20} color="#ef4444" />
                </Pressable>
              )}
            </View>
          ))}
          {errors.times && (
            <Text style={styles.errorTextSmall}>{errors.times}</Text>
          )}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Observações (opcional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Ex: Tomar após as refeições"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <Pressable
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Cadastrando...' : 'Cadastrar Medicamento'}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f9ff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0ea5e9',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  backButton: {
    marginRight: 16,
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0c4a6e',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#ffffff',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 2,
    borderColor: '#bae6fd',
  },
  textArea: {
    minHeight: 100,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  typeButtonActive: {
    backgroundColor: '#0ea5e9',
    borderColor: '#0ea5e9',
  },
  typeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  typeTextActive: {
    color: '#ffffff',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addTimeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addTimeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0ea5e9',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  timeIcon: {
    marginRight: 12,
  },
  timeInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  removeTimeButton: {
    marginLeft: 12,
    padding: 4,
  },
  submitButton: {
    backgroundColor: '#0ea5e9',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  errorText: {
    color: '#dc2626',
    fontSize: 15,
    fontWeight: '600',
  },
  errorTextSmall: {
    color: '#ef4444',
    fontSize: 13,
    marginTop: 6,
    marginLeft: 4,
  },
  inputError: {
    borderColor: '#ef4444',
    borderWidth: 2,
  },
});
