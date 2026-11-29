import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getMe, updateUsername } from './TokenApi';
import RingFill from '../components/RingFill';
import { ChevronRightIcon, FlameIcon, MoonIcon } from '../components/Icons';
import { Card, Eyebrow, PageHeader, PrimaryButton, SoftButton, Toggle, initialsOf } from '../components/ui';
import { ACCENT, F, alpha, line, ls, useTheme } from '../theme';

export default function ProfileScreen({ onOpenStreak }) {
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const me = await getMe();
      setUser(me);
      setUsername(me.username || '');
    } catch (e) {
      setMessage(e.message || 'Could not load profile.');
    } finally {
      setLoading(false);
    }
  }

  async function saveUsername() {
    const next = username.trim();
    if (next === (user?.username || '')) {
      setEditing(false);
      return;
    }
    setSaving(true);
    setMessage('');
    try {
      const updated = await updateUsername(next);
      setUser(updated);
      setUsername(updated.username || '');
      setEditing(false);
      setMessage('Username saved.');
    } catch (e) {
      setMessage(e.message || 'Could not save username.');
    } finally {
      setSaving(false);
    }
  }

  function cancelEdit() {
    setUsername(user?.username || '');
    setEditing(false);
    setMessage('');
  }


  const { t, setDarkMode } = useTheme();
  const streak = user?.current_streak ?? 0;

  if (loading && !user) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator color={ACCENT.g2} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: t.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <PageHeader title="Profile" streak={streak} credits={user?.token_balance ?? 0} />

        {/* initials inside a mint ring: the ring fills up over a 7-day streak */}
        <RingFill size={120} variant="ring" frac={Math.min(streak, 7) / 7} style={styles.avatarRing}>
          <LinearGradient
            colors={[ACCENT.g1, ACCENT.g2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.avatar}
          >
            <Text style={styles.avatarText}>{initialsOf(user?.name)}</Text>
          </LinearGradient>
        </RingFill>
        <Text style={[styles.name, { color: t.ink }]}>{user?.name || '—'}</Text>
        <Text style={[styles.email, { color: t.muted }]}>{user?.email || ''}</Text>

        <Card style={styles.usernameCard}>
          <Eyebrow>USERNAME</Eyebrow>
          {editing ? (
            <>
              <TextInput
                style={[styles.input, { backgroundColor: t.bg, borderColor: line(t, 0.08), color: t.ink }]}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="username"
                placeholderTextColor={alpha(t.muted, 0.7)}
                maxLength={30}
              />
              <View style={styles.editRow}>
                <SoftButton label="Cancel" onPress={cancelEdit} disabled={saving} />
                <PrimaryButton
                  label={saving ? 'Saving…' : 'Save'}
                  size="small"
                  onPress={saveUsername}
                  disabled={saving}
                />
              </View>
            </>
          ) : (
            <View style={styles.rowBetween}>
              <Text style={[styles.username, { color: t.ink }]}>
                {user?.username ? `@${user.username}` : 'Not set'}
              </Text>
              <Pressable onPress={() => setEditing(true)} hitSlop={8}>
                <Text style={styles.edit}>Edit</Text>
              </Pressable>
            </View>
          )}
        </Card>

        <Pressable
          style={[styles.rowCard, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}
          onPress={onOpenStreak}
        >
          <View style={[styles.tile, { backgroundColor: alpha(ACCENT.flameTile, 0.12) }]}>
            <FlameIcon size={26} />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowLabel, { color: t.muted }]}>Current streak</Text>
            <Text style={[styles.rowValue, { color: t.ink }]}>{streak} days</Text>
          </View>
          <ChevronRightIcon size={20} color={t.muted} />
        </Pressable>

        <View style={[styles.rowCard, { backgroundColor: t.surface, borderColor: line(t, 0.06), paddingRight: 16 }]}>
          <View style={[styles.tile, { backgroundColor: alpha(ACCENT.moon, 0.12) }]}>
            <MoonIcon size={24} />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowTitle, { color: t.ink }]}>Dark mode</Text>
            <Text style={[styles.rowLabel, { color: t.muted }]}>Easier on the eyes at night</Text>
          </View>
          <Toggle value={t.dark} onChange={setDarkMode} />
        </View>

        {message ? <Text style={[styles.message, { color: t.muted }]}>{message}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// sizes from the Figma "Profile" frame
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingTop: 62, paddingHorizontal: 24, paddingBottom: 120, alignItems: 'center' },

  avatarRing: { marginTop: 28, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 92, height: 92, borderRadius: 46, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 32, fontFamily: F.bold, color: '#FFFFFF' },
  name: { fontSize: 24, fontFamily: F.bold, letterSpacing: ls(24, -1), marginTop: 16 },
  email: { fontSize: 15, fontFamily: F.regular, marginTop: 2 },

  usernameCard: { alignSelf: 'stretch', marginTop: 28, gap: 6 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  username: { fontSize: 18, fontFamily: F.semibold },
  edit: { fontSize: 15, fontFamily: F.semibold, color: ACCENT.g2 },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: F.medium,
    marginTop: 4,
  },
  editRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },

  rowCard: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 10,
    paddingVertical: 16,
    paddingLeft: 16,
    paddingRight: 18,
    borderRadius: 20,
    borderWidth: 1,
  },
  tile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 13, fontFamily: F.medium },
  rowValue: { fontSize: 20, fontFamily: F.bold },
  rowTitle: { fontSize: 17, fontFamily: F.bold },
  message: { fontSize: 14, fontFamily: F.regular, marginTop: 14 },
});
