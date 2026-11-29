import { useState } from 'react';
import { StyleSheet, Text, View, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { API_URL, API_HEADERS } from '../api';
import PopupAlert from '../components/PopupAlert';
import { AppIcon, Field, LinkLine, PrimaryButton } from '../components/ui';
import { F, ls, useTheme } from '../theme';

function errorText(detail) {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg || String(d)).join('\n');
  return 'Something went wrong.';
}

export default function LoginScreen({ onLoginSuccess, onCreateAccount }) {
  const { t } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [alert, setAlert] = useState({ visible: false, title: '', message: '' });
  const [busy, setBusy] = useState(false);

  function showError(title, message) {
    setAlert({ visible: true, title, message });
  }

  async function handleLogin() {
    if (email === '' || password === '') {
      showError('Missing details', 'Please enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(API_URL + '/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...API_HEADERS,
        },
        body: JSON.stringify({ email: email, password: password }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await response.json();
      if (!response.ok) {
        showError('Login failed', errorText(data.detail));
        return;
      }
      onLoginSuccess(data.access_token);
    } catch (error) {
      showError('Connection error', 'Could not connect to the server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: t.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <AppIcon size={72} />
        <Text style={[styles.title, { color: t.ink }]}>Log in</Text>
        <Text style={[styles.subtitle, { color: t.muted }]}>Welcome back. Keep your focus streak going.</Text>

        <View style={styles.form}>
          <Field
            label="AUP email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@aup.edu"
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
            style={styles.gapField}
          />
          <PrimaryButton
            label={busy ? 'Logging in…' : 'Log In'}
            onPress={handleLogin}
            disabled={busy}
            style={styles.gapButton}
          />
        </View>

        <View style={styles.grow} />
        <LinkLine text="New here?" link="Create an account" onPress={onCreateAccount} />
      </ScrollView>

      <PopupAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        onClose={() => setAlert({ visible: false, title: '', message: '' })}
      />
    </KeyboardAvoidingView>
  );
}

// spacing copied from the Figma "Log in" frame (390 x 844)
const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, paddingTop: 62 + 70, paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 34, fontFamily: F.bold, letterSpacing: ls(34, -2), marginTop: 28 },
  subtitle: { fontSize: 15, fontFamily: F.regular, marginTop: 6 },
  form: { marginTop: 32 },
  gapField: { marginTop: 22 },
  gapButton: { marginTop: 36 },
  grow: { flex: 1 },
});
