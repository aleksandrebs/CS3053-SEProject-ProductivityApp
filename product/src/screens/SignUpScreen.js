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

export default function SignUpScreen({ onSignUp, onBackToLogin }) {
  const { t } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [alert, setAlert] = useState({ visible: false, title: '', message: '' });
  const [busy, setBusy] = useState(false);

  function showError(title, message) {
    setAlert({ visible: true, title, message });
  }

  async function handleSignUp() {
    if (name === '' || email === '' || password === '' || confirmPassword === '') {
      showError('Missing details', 'Please fill in all the fields.');
      return;
    }
    if (password !== confirmPassword) {
      showError('Passwords do not match', 'Check both password fields and try again.');
      return;
    }
    setBusy(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(API_URL + '/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...API_HEADERS,
        },
        body: JSON.stringify({ name: name, email: email, password: password }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await response.json();
      if (!response.ok) {
        showError('Sign up failed', errorText(data.detail));
        return;
      }
      onSignUp();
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
        <AppIcon size={56} />
        <Text style={[styles.title, { color: t.ink }]}>Create account</Text>
        <Text style={[styles.subtitle, { color: t.muted }]}>
          Join with your AUP email and start building a streak.
        </Text>

        <View style={styles.form}>
          <Field label="Full name" labelGap={6} value={name} onChangeText={setName} placeholder="Your name" />
          <Field
            label="AUP email"
            labelGap={6}
            style={styles.gapField}
            value={email}
            onChangeText={setEmail}
            placeholder="you@aup.edu"
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />
          <Field
            label="Password"
            labelGap={6}
            style={styles.gapField}
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            secureTextEntry
          />
          <Field
            label="Confirm password"
            labelGap={6}
            style={styles.gapField}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Type your password again"
            secureTextEntry
          />
          <PrimaryButton
            label={busy ? 'Creating…' : 'Sign Up'}
            onPress={handleSignUp}
            disabled={busy}
            style={styles.gapButton}
          />
        </View>

        <View style={styles.grow} />
        <LinkLine text="Already have an account?" link="Log in" onPress={onBackToLogin} />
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

// spacing copied from the Figma "Sign up" frame (390 x 844)
const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, paddingTop: 62 + 24, paddingHorizontal: 24, paddingBottom: 40 },
  title: { fontSize: 30, fontFamily: F.bold, letterSpacing: ls(30, -2), marginTop: 20 },
  subtitle: { fontSize: 15, fontFamily: F.regular, marginTop: 6 },
  form: { marginTop: 24 },
  gapField: { marginTop: 16 },
  gapButton: { marginTop: 30 },
  grow: { flex: 1 },
});
