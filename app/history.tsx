import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Medication, MedicationLog } from '@/types/database';
import { ArrowLeft, Pill, Droplets, Calendar, Clock, Check, X, AlertCircle } from 'lucide-react-native';

interface LogWithMedication extends MedicationLog {
  medication?: Medication;
}

export default function HistoryScreen() {
  const router = useRouter();
  const { user, profile, selectedPatientId } = useAuth();
  const [logs, setLogs] = useState<LogWithMedication[]>([]);
  const [loading, setLoading] = useState(true);

  const currentPatientId = profile?.user_type === 'caregiver' ? selectedPatientId : user?.id;

  useEffect(() => {
    if (profile?.user_type === 'caregiver' && !selectedPatientId) {
      Alert.alert('Atenção', 'Selecione um paciente primeiro');
      router.back();
      return;
    }
    loadHistory();
  }, [profile, selectedPatientId]);

  const loadHistory = async () => {
    if (!currentPatientId) return;

    setLoading(true);

    const { data: logsData } = await supabase
      .from('medication_logs')
      .select('*')
      .eq('patient_id', currentPatientId)
      .order('scheduled_time', { ascending: false })
      .limit(100);

    if (logsData) {
      const medicationIds = [...new Set(logsData.map((log) => log.medication_id))];

      const { data: medsData } = await supabase
        .from('medications')
        .select('*')
        .in('id', medicationIds);

      const logsWithMeds = logsData.map((log) => ({
        ...log,
        medication: medsData?.find((med) => med.id === log.medication_id),
      }));

      setLogs(logsWithMeds);
    }

    setLoading(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'taken':
        return <Check size={20} color="#10b981" />;
      case 'missed':
        return <X size={20} color="#ef4444" />;
      default:
        return <AlertCircle size={20} color="#f59e0b" />;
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

  const groupLogsByDate = () => {
    const grouped: { [key: string]: LogWithMedication[] } = {};

    logs.forEach((log) => {
      const date = new Date(log.scheduled_time);
      const dateKey = date.toLocaleDateString('pt-BR');

      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(log);
    });

    return grouped;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const groupedLogs = groupLogsByDate();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#1e293b" />
        </Pressable>
        <Text style={styles.title}>Histórico</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {logs.length === 0 ? (
          <View style={styles.emptyState}>
            <Calendar size={48} color="#cbd5e1" />
            <Text style={styles.emptyText}>Nenhum registro encontrado</Text>
          </View>
        ) : (
          Object.entries(groupedLogs).map(([date, dateLogs]) => (
            <View key={date} style={styles.dateGroup}>
              <View style={styles.dateHeader}>
                <Calendar size={20} color="#2563eb" />
                <Text style={styles.dateText}>{date}</Text>
              </View>

              {dateLogs.map((log) => {
                const med = log.medication;
                if (!med) return null;

                return (
                  <View key={log.id} style={styles.logCard}>
                    <View style={styles.logHeader}>
                      <View style={styles.logInfo}>
                        {med.type === 'pill' ? (
                          <Pill size={24} color="#2563eb" />
                        ) : (
                          <Droplets size={24} color="#2563eb" />
                        )}
                        <View style={styles.logDetails}>
                          <Text style={styles.logName}>{med.name}</Text>
                          <Text style={styles.logDose}>
                            {med.quantity} {med.unit === 'capsules' ? 'cápsulas' : 'ml'}
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.statusBadge, { backgroundColor: getStatusColor(log.status) }]}>
                        {getStatusIcon(log.status)}
                        <Text style={styles.statusText}>{getStatusText(log.status)}</Text>
                      </View>
                    </View>

                    <View style={styles.logTimes}>
                      <View style={styles.timeRow}>
                        <Clock size={16} color="#64748b" />
                        <Text style={styles.timeLabel}>Agendado:</Text>
                        <Text style={styles.timeValue}>
                          {new Date(log.scheduled_time).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </View>

                      {log.taken_at && (
                        <View style={styles.timeRow}>
                          <Check size={16} color="#10b981" />
                          <Text style={styles.timeLabel}>Tomado:</Text>
                          <Text style={styles.timeValue}>
                            {new Date(log.taken_at).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </Text>
                        </View>
                      )}
                    </View>

                    {log.notes && (
                      <Text style={styles.logNotes}>Obs: {log.notes}</Text>
                    )}
                  </View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 24,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 18,
    color: '#94a3b8',
    marginTop: 16,
  },
  dateGroup: {
    marginBottom: 32,
  },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  dateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#334155',
  },
  logCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  logTimes: {
    gap: 8,
    marginBottom: 8,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeLabel: {
    fontSize: 14,
    color: '#64748b',
  },
  timeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  logNotes: {
    fontSize: 14,
    color: '#64748b',
    fontStyle: 'italic',
    marginTop: 4,
  },
});
