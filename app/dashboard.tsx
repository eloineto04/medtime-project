import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Medication, MedicationLog } from '@/types/database';
import { Pill, Droplets, Plus, History, Bell, LogOut, Clock, Check, X } from 'lucide-react-native';

export default function DashboardScreen() {
  const router = useRouter();
  const { user, profile, signOut } = useAuth();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [todayLogs, setTodayLogs] = useState<MedicationLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !profile) {
      router.replace('/');
      return;
    }

    loadData();
  }, [user, profile]);

  useFocusEffect(
    useCallback(() => {
      if (user && profile) {
        loadData();
      }
    }, [user, profile])
  );

  const loadData = async () => {
    if (!user?.id) return;

    setLoading(true);

    const { data: medsData, error: medsError } = await supabase
      .from('medications')
      .select('*')
      .eq('patient_id', user.id)
      .eq('active', true)
      .order('created_at', { ascending: false });

    if (medsError) {
      console.error('Error loading medications:', medsError);
    }

    if (medsData) {
      console.log('Medications loaded:', medsData.length);
      setMedications(medsData);
    } else {
      setMedications([]);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const { data: logsData, error: logsError } = await supabase
      .from('medication_logs')
      .select('*')
      .eq('patient_id', user.id)
      .gte('scheduled_time', today.toISOString())
      .lt('scheduled_time', tomorrow.toISOString())
      .order('scheduled_time', { ascending: true });

    if (logsError) {
      console.error('Error loading logs:', logsError);
    }

    if (logsData) {
      console.log('Logs loaded:', logsData.length);
      setTodayLogs(logsData);
    } else {
      setTodayLogs([]);
    }

    setLoading(false);
  };

  const handleMarkAsTaken = async (logId: string) => {
    const { error } = await supabase
      .from('medication_logs')
      .update({
        status: 'taken',
        taken_at: new Date().toISOString(),
      })
      .eq('id', logId);

    if (error) {
      Alert.alert('Erro', 'Erro ao marcar medicamento como tomado');
    } else {
      loadData();
    }
  };

  const handleMarkAsMissed = async (logId: string) => {
    const { error } = await supabase
      .from('medication_logs')
      .update({
        status: 'missed',
      })
      .eq('id', logId);

    if (error) {
      Alert.alert('Erro', 'Erro ao marcar medicamento como não tomado');
    } else {
      loadData();
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sair',
      'Deseja realmente sair?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/login');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const getMedicationById = (medId: string) => {
    return medications.find((m) => m.id === medId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'taken':
        return '#10b981';
      case 'missed':
        return '#ef4444';
      default:
        return '#f59e0b';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'taken':
        return 'Tomado';
      case 'missed':
        return 'Não tomado';
      default:
        return 'Pendente';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Olá, {profile?.full_name}</Text>
            <Text style={styles.patientSubtitle}>Seus medicamentos de hoje</Text>
          </View>
          <Pressable onPress={handleSignOut} style={styles.logoutButton}>
            <LogOut size={24} color="#ffffff" />
          </Pressable>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Medicamentos de Hoje</Text>
            <Pressable onPress={() => router.push('/notifications')} style={styles.bellButton}>
              <Bell size={24} color="#ffffff" />
            </Pressable>
          </View>

          {todayLogs.length === 0 ? (
            <View style={styles.emptyState}>
              <Clock size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>Nenhum medicamento agendado para hoje</Text>
            </View>
          ) : (
            todayLogs.map((log) => {
              const med = getMedicationById(log.medication_id);
              if (!med) return null;

              return (
                <View key={log.id} style={styles.logCard}>
                  <View style={styles.logHeader}>
                    <View style={styles.logInfo}>
                      {med.type === 'pill' ? (
                        <Pill size={24} color="#0ea5e9" />
                      ) : (
                        <Droplets size={24} color="#06b6d4" />
                      )}
                      <View style={styles.logDetails}>
                        <Text style={styles.logName}>{med.name}</Text>
                        <Text style={styles.logDose}>
                          {med.quantity} {med.unit === 'capsules' ? 'cápsulas' : 'ml'}
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(log.status) }]}>
                      <Text style={styles.statusText}>{getStatusText(log.status)}</Text>
                    </View>
                  </View>

                  <Text style={styles.logTime}>
                    {new Date(log.scheduled_time).toLocaleTimeString('pt-BR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>

                  {log.status === 'pending' && (
                    <View style={styles.logActions}>
                      <Pressable
                        style={[styles.logButton, styles.logButtonSuccess]}
                        onPress={() => handleMarkAsTaken(log.id)}
                      >
                        <Check size={18} color="#ffffff" />
                        <Text style={styles.logButtonText}>Tomado</Text>
                      </Pressable>

                      <Pressable
                        style={[styles.logButton, styles.logButtonDanger]}
                        onPress={() => handleMarkAsMissed(log.id)}
                      >
                        <X size={18} color="#ffffff" />
                        <Text style={styles.logButtonText}>Não Tomado</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Medicamentos Cadastrados</Text>

          {medications.length === 0 ? (
            <View style={styles.emptyState}>
              <Pill size={48} color="#cbd5e1" />
              <Text style={styles.emptyText}>Nenhum medicamento cadastrado</Text>
            </View>
          ) : (
            medications.map((med) => (
              <View key={med.id} style={styles.medCard}>
                <View style={styles.medHeader}>
                  {med.type === 'pill' ? (
                    <Pill size={24} color="#8b5cf6" />
                  ) : (
                    <Droplets size={24} color="#06b6d4" />
                  )}
                  <View style={styles.medInfo}>
                    <Text style={styles.medName}>{med.name}</Text>
                    <Text style={styles.medDose}>
                      {med.quantity} {med.unit === 'capsules' ? 'cápsulas' : 'ml'}
                    </Text>
                  </View>
                </View>

                <View style={styles.medTimes}>
                  <Text style={styles.medTimesLabel}>Horários:</Text>
                  <View style={styles.timesContainer}>
                    {med.times.map((time, index) => (
                      <View key={index} style={styles.timeChip}>
                        <Clock size={14} color="#0ea5e9" />
                        <Text style={styles.timeText}>{time}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {med.notes && (
                  <Text style={styles.medNotes}>Obs: {med.notes}</Text>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomNav}>
        <Pressable
          style={styles.navButton}
          onPress={() => router.push('/register')}
        >
          <Plus size={24} color="#ffffff" />
          <Text style={styles.navButtonText}>Adicionar</Text>
        </Pressable>

        <Pressable
          style={styles.navButton}
          onPress={() => router.push('/history')}
        >
          <History size={24} color="#ffffff" />
          <Text style={styles.navButtonText}>Histórico</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f9ff',
  },
  header: {
    backgroundColor: '#0ea5e9',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#0284c7',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  patientName: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 4,
  },
  patientSubtitle: {
    fontSize: 16,
    color: '#e0f2fe',
    marginTop: 4,
  },
  logoutButton: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
  },
  changePatientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  changePatientText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563eb',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0c4a6e',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 12,
  },
  logCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0ea5e9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  logInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  logDetails: {
    flex: 1,
  },
  logName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  logDose: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  logTime: {
    fontSize: 16,
    color: '#0ea5e9',
    fontWeight: '600',
    marginBottom: 12,
  },
  logActions: {
    flexDirection: 'row',
    gap: 8,
  },
  logButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  logButtonSuccess: {
    backgroundColor: '#10b981',
  },
  logButtonDanger: {
    backgroundColor: '#f97316',
  },
  logButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  medCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#8b5cf6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  medHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
  },
  medDose: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  medTimes: {
    marginBottom: 8,
  },
  medTimesLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  timesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  timeText: {
    fontSize: 14,
    color: '#0284c7',
    fontWeight: '600',
  },
  medNotes: {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 0,
    paddingHorizontal: 24,
    paddingVertical: 12,
    paddingBottom: 24,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  navButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0ea5e9',
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  navButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  bellButton: {
    backgroundColor: '#f97316',
    padding: 8,
    borderRadius: 12,
  },
  noPatientContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 24,
  },
  noPatientTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: '#1e293b',
    marginTop: 24,
    marginBottom: 8,
    textAlign: 'center',
  },
  noPatientText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  selectPatientButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  selectPatientButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
