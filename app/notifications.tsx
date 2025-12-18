import { View, Text, StyleSheet, Pressable, ScrollView, Switch, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import { ArrowLeft, Bell, BellOff, Clock } from 'lucide-react-native';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function NotificationsScreen() {
  const router = useRouter();
  const { profile } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [remindersBefore, setRemindersBefore] = useState(true);

  useEffect(() => {
    checkNotificationPermissions();
  }, []);

  const checkNotificationPermissions = async () => {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    setNotificationsEnabled(existingStatus === 'granted');
  };

  const requestNotificationPermissions = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Não disponível',
        'Notificações push não estão disponíveis na versão web. Use a versão mobile do aplicativo.'
      );
      return;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    setNotificationsEnabled(status === 'granted');

    if (status !== 'granted') {
      Alert.alert(
        'Permissão Negada',
        'Para receber lembretes de medicação, é necessário permitir notificações nas configurações do dispositivo.'
      );
    } else {
      Alert.alert('Sucesso', 'Notificações ativadas com sucesso!');
      scheduleTestNotification();
    }
  };

  const scheduleTestNotification = async () => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'MedTime',
        body: 'Notificações ativadas! Você receberá lembretes dos seus medicamentos.',
        sound: true,
      },
      trigger: {
        seconds: 2,
      },
    });
  };

  const toggleNotifications = async (value: boolean) => {
    if (value) {
      await requestNotificationPermissions();
    } else {
      setNotificationsEnabled(false);
      await Notifications.cancelAllScheduledNotificationsAsync();
      Alert.alert('Desativado', 'Notificações desativadas. Você não receberá mais lembretes.');
    }
  };

  const scheduleExampleNotification = async () => {
    if (!notificationsEnabled) {
      Alert.alert('Erro', 'Ative as notificações primeiro');
      return;
    }

    if (Platform.OS === 'web') {
      Alert.alert(
        'Não disponível',
        'Notificações push não estão disponíveis na versão web.'
      );
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Hora do Medicamento',
        body: 'Não esqueça de tomar seu medicamento!',
        sound: true,
        data: { type: 'medication_reminder' },
      },
      trigger: {
        seconds: 5,
      },
    });

    Alert.alert('Agendado', 'Uma notificação de teste será exibida em 5 segundos');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#1e293b" />
        </Pressable>
        <Text style={styles.title}>Notificações</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.infoCard}>
          <Bell size={32} color="#2563eb" />
          <Text style={styles.infoTitle}>Lembretes de Medicação</Text>
          <Text style={styles.infoText}>
            Receba notificações nos horários dos seus medicamentos para não esquecer de tomá-los.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Configurações</Text>

          <View style={styles.settingCard}>
            <View style={styles.settingInfo}>
              <Bell size={24} color="#2563eb" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>Ativar Notificações</Text>
                <Text style={styles.settingDescription}>
                  Receba lembretes dos horários de medicação
                </Text>
              </View>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={toggleNotifications}
              trackColor={{ false: '#cbd5e1', true: '#2563eb' }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={[styles.settingCard, !notificationsEnabled && styles.settingDisabled]}>
            <View style={styles.settingInfo}>
              <Clock size={24} color={notificationsEnabled ? '#2563eb' : '#cbd5e1'} />
              <View style={styles.settingText}>
                <Text style={[styles.settingTitle, !notificationsEnabled && styles.textDisabled]}>
                  Lembrete Antecipado
                </Text>
                <Text style={[styles.settingDescription, !notificationsEnabled && styles.textDisabled]}>
                  Notificação 10 minutos antes do horário
                </Text>
              </View>
            </View>
            <Switch
              value={remindersBefore}
              onValueChange={setRemindersBefore}
              disabled={!notificationsEnabled}
              trackColor={{ false: '#cbd5e1', true: '#2563eb' }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        {notificationsEnabled && (
          <Pressable style={styles.testButton} onPress={scheduleExampleNotification}>
            <Bell size={20} color="#ffffff" />
            <Text style={styles.testButtonText}>Testar Notificação</Text>
          </Pressable>
        )}

        {Platform.OS === 'web' && (
          <View style={styles.warningCard}>
            <BellOff size={24} color="#f59e0b" />
            <Text style={styles.warningText}>
              Notificações push não estão disponíveis na versão web. Para receber lembretes,
              use a versão mobile do aplicativo.
            </Text>
          </View>
        )}

        <View style={styles.tipsSection}>
          <Text style={styles.tipsTitle}>Dicas</Text>
          <View style={styles.tipItem}>
            <Text style={styles.tipBullet}>•</Text>
            <Text style={styles.tipText}>
              Mantenha o aplicativo instalado para receber notificações mesmo quando estiver fechado
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Text style={styles.tipBullet}>•</Text>
            <Text style={styles.tipText}>
              Certifique-se de que as notificações do MedTime estão permitidas nas configurações do seu dispositivo
            </Text>
          </View>
          <View style={styles.tipItem}>
            <Text style={styles.tipBullet}>•</Text>
            <Text style={styles.tipText}>
              Configure seus medicamentos com horários precisos para receber lembretes no momento certo
            </Text>
          </View>
        </View>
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
  infoCard: {
    backgroundColor: '#eff6ff',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  settingCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  settingDisabled: {
    opacity: 0.5,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#64748b',
  },
  textDisabled: {
    color: '#cbd5e1',
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  testButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  warningCard: {
    backgroundColor: '#fef3c7',
    padding: 20,
    borderRadius: 12,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#92400e',
    lineHeight: 20,
  },
  tipsSection: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  tipItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  tipBullet: {
    fontSize: 16,
    color: '#2563eb',
    marginRight: 8,
    fontWeight: 'bold',
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#64748b',
    lineHeight: 20,
  },
});
