import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useState, useEffect } from 'react';
import { LogIn, UserPlus } from 'lucide-react-native';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, signUp, profile, session } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [userType, setUserType] = useState<'patient' | 'caregiver'>('patient');
  const [loading, setLoading] = useState(false);
  const [loginTimeout, setLoginTimeout] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (session && profile) {
      if (loginTimeout) {
        clearTimeout(loginTimeout);
        setLoginTimeout(null);
      }
      setLoading(false);
      router.replace('/dashboard');
    }
  }, [session, profile]);

  useEffect(() => {
    return () => {
      if (loginTimeout) {
        clearTimeout(loginTimeout);
      }
    };
  }, [loginTimeout]);

  const handleSignIn = async () => {
    if (!username || !password) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    setLoading(true);

    const timeout = setTimeout(() => {
      setLoading(false);
      Alert.alert(
        'Erro de conexão',
        'Não foi possível completar o login. Verifique sua conexão e tente novamente.'
      );
    }, 10000);

    setLoginTimeout(timeout);

    const { error } = await signIn(username, password);

    if (error) {
      if (loginTimeout) {
        clearTimeout(loginTimeout);
        setLoginTimeout(null);
      }
      setLoading(false);
      Alert.alert('Erro', error.message || 'Usuário ou senha incorretos');
    }
  };

  const handleSignUp = async () => {
    if (!password || !fullName) {
      Alert.alert('Erro', 'Preencha todos os campos');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Erro', 'A senha deve ter pelo menos 6 caracteres');
      return;
    }

    const generatedUsername = fullName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 20);

    if (generatedUsername.length < 3) {
      Alert.alert('Erro', 'O nome deve ter pelo menos 3 caracteres');
      return;
    }

    setLoading(true);
    const { error } = await signUp(generatedUsername, password, fullName, userType);
    setLoading(false);

    if (error) {
      Alert.alert('Erro', error.message || 'Erro ao criar conta');
    } else {
      Alert.alert(
        'Sucesso',
        `Conta criada com sucesso!\n\nSeu nome de usuário é: ${generatedUsername}\n\nUse este nome de usuário para fazer login.`
      );
      setUsername(generatedUsername);
      setIsSignUp(false);
      setPassword('');
      setFullName('');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>{isSignUp ? 'Criar Conta' : 'Entrar'}</Text>
        <Text style={styles.subtitle}>
          {isSignUp ? 'Cadastre-se no MedTime' : 'Acesse sua conta'}
        </Text>
      </View>

      <View style={styles.form}>
        {isSignUp && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome Completo</Text>
            <TextInput
              style={styles.input}
              placeholder="Digite seu nome"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
            />
          </View>
        )}

        {!isSignUp && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nome de Usuário</Text>
            <TextInput
              style={styles.input}
              placeholder="Digite seu usuário"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite sua senha"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />
        </View>

        {isSignUp && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tipo de Usuário</Text>
            <View style={styles.userTypeContainer}>
              <Pressable
                style={[
                  styles.userTypeButton,
                  userType === 'patient' && styles.userTypeButtonActive,
                ]}
                onPress={() => setUserType('patient')}
              >
                <Text
                  style={[
                    styles.userTypeText,
                    userType === 'patient' && styles.userTypeTextActive,
                  ]}
                >
                  Paciente
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.userTypeButton,
                  userType === 'caregiver' && styles.userTypeButtonActive,
                ]}
                onPress={() => setUserType('caregiver')}
              >
                <Text
                  style={[
                    styles.userTypeText,
                    userType === 'caregiver' && styles.userTypeTextActive,
                  ]}
                >
                  Cuidador
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={isSignUp ? handleSignUp : handleSignIn}
          disabled={loading}
        >
          {isSignUp ? (
            <UserPlus size={20} color="#ffffff" style={styles.buttonIcon} />
          ) : (
            <LogIn size={20} color="#ffffff" style={styles.buttonIcon} />
          )}
          <Text style={styles.buttonText}>
            {loading ? 'Carregando...' : isSignUp ? 'Criar Conta' : 'Entrar'}
          </Text>
        </Pressable>

        <Pressable
          style={styles.switchButton}
          onPress={() => setIsSignUp(!isSignUp)}
        >
          <Text style={styles.switchButtonText}>
            {isSignUp ? 'Já tem uma conta? Entrar' : 'Não tem conta? Criar Conta'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f9ff',
  },
  contentContainer: {
    padding: 24,
    paddingTop: 60,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#0c4a6e',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#0369a1',
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0c4a6e',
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
  userTypeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  userTypeButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  userTypeButtonActive: {
    backgroundColor: '#0ea5e9',
    borderColor: '#0ea5e9',
  },
  userTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
  },
  userTypeTextActive: {
    color: '#ffffff',
  },
  button: {
    backgroundColor: '#0ea5e9',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    shadowColor: '#0ea5e9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 12,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  switchButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  switchButtonText: {
    color: '#0ea5e9',
    fontSize: 16,
    fontWeight: '600',
  },
});
