import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';
import { getStreakHistory } from './TokenApi';
import { CheckCircleIcon, CheckIcon, ChevronLeftIcon, FlameIcon } from '../components/Icons';
import { ACCENT, F, SHADOW, alpha, line, ls, useTheme } from '../theme';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// '2026-11-27' or a full timestamp -> Date
function toDate(iso) {
  return new Date(iso.includes('T') ? iso : iso + 'T12:00:00');
}

// local date -> '2026-11-27'
function isoDay(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "Fri, Nov 27"  (withYear: "Mon, Nov 23, 2026")
function formatDay(iso, withYear = false) {
  if (!iso) return '—';
  const d = toDate(iso);
  const base = `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
  return withYear ? `${base}, ${d.getFullYear()}` : base;
}

// "Nov 27, 14:10"
function formatWhen(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${hh}:${mm}`;
}

// Monday..Sunday of this week as '2026-11-23' strings
function thisWeek() {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  return WEEK.map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return isoDay(d);
  });
}

export default function StreakScreen({ onBack }) {
  const { t } = useTheme();
  const [current, setCurrent] = useState(0);
  const [startedOn, setStartedOn] = useState(null);
  const [lastActive, setLastActive] = useState(null);
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getStreakHistory()
      .then((r) => {
        setCurrent(r.current_streak || 0);
        setStartedOn(r.started_on || null);
        setLastActive(r.last_active_at || null);
        setDays(r.days || []);
      })
      .catch((e) => setError(e.message || 'Could not load streak.'))
      .finally(() => setLoading(false));
  }, []);

  const checked = new Set(days.map((d) => d.day));
  const week = thisWeek();

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable onPress={onBack} style={styles.back} hitSlop={8}>
          <ChevronLeftIcon size={22} color={t.ink} />
          <Text style={[styles.backText, { color: t.ink }]}>Back</Text>
        </Pressable>

        {loading ? (
          <ActivityIndicator color={ACCENT.g2} style={{ marginTop: 48 }} />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <>
            {/* streak number + this week's check-ins */}
            <View style={[styles.hero, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
              <View style={styles.heroTop}>
                <View style={[styles.flameTile, { backgroundColor: alpha(ACCENT.flameTile, 0.12) }]}>
                  <FlameIcon size={30} />
                </View>
                <View>
                  <Text style={[styles.big, { color: t.ink }]}>{current}</Text>
                  <Text style={[styles.sub, { color: t.muted }]}>
                    {current === 1 ? 'day in a row' : 'days in a row'}
                  </Text>
                </View>
              </View>
              <View style={styles.week}>
                {week.map((day, i) => {
                  const on = checked.has(day);
                  return (
                    <View
                      key={day}
                      style={[styles.day, { backgroundColor: on ? alpha(ACCENT.orange, 0.12) : t.track }]}
                    >
                      <Text style={[styles.dayLetter, { color: on ? ACCENT.orange : t.muted }]}>{WEEK[i]}</Text>
                      {on ? (
                        <CheckIcon size={16} color={ACCENT.orange} />
                      ) : (
                        <View style={[styles.dayDot, { backgroundColor: alpha(t.muted, 0.4) }]} />
                      )}
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={[styles.meta, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: t.muted }]}>Started</Text>
                <Text style={[styles.metaValue, { color: t.ink }]}>
                  {current > 0 ? formatDay(startedOn, true) : 'No active streak'}
                </Text>
              </View>
              <View style={[styles.divider, { backgroundColor: line(t, 0.07) }]} />
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: t.muted }]}>Last check-in</Text>
                <Text style={[styles.metaValue, { color: t.ink }]}>{formatWhen(lastActive)}</Text>
              </View>
            </View>

            <Text style={[styles.section, { color: t.ink }]}>Check-in history</Text>
            <Text style={[styles.hint, { color: t.muted }]}>Each day you start the timer is saved here.</Text>

            {days.length === 0 ? (
              <Text style={[styles.empty, { color: t.muted }]}>No history yet. Start a focus session to begin.</Text>
            ) : (
              <View style={[styles.history, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
                {days.map((item, index) => {
                  const isStart = startedOn && item.day === startedOn && current > 0;
                  const latest = index === 0;
                  const tag = isStart ? 'Streak started' : latest ? 'Latest' : null;
                  return (
                    <View key={item.day}>
                      {index > 0 ? <View style={[styles.divider, { backgroundColor: line(t, 0.06) }]} /> : null}
                      <View style={styles.row}>
                        <CheckCircleIcon size={22} color={latest ? ACCENT.orange : t.muted} />
                        <Text
                          style={[
                            styles.dayText,
                            { color: t.ink, fontFamily: latest ? F.semibold : F.regular },
                          ]}
                        >
                          {formatDay(item.day)}
                        </Text>
                        {tag ? (
                          <View
                            style={[
                              styles.tag,
                              { backgroundColor: tag === 'Latest' ? alpha(ACCENT.orange, 0.12) : t.track },
                            ]}
                          >
                            <Text style={[styles.tagText, { color: tag === 'Latest' ? ACCENT.orange : t.muted }]}>
                              {tag}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

// sizes from the Figma "Streak" frame (option B, orange accents)
const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingTop: 62, paddingHorizontal: 24, paddingBottom: 40 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 6, alignSelf: 'flex-start' },
  backText: { fontSize: 16, fontFamily: F.semibold },
  error: { color: '#C1121F', fontSize: 14, fontFamily: F.regular, marginTop: 24 },

  hero: {
    marginTop: 14,
    paddingTop: 22,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 1,
    gap: 16,
    boxShadow: SHADOW.card,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flameTile: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  big: { fontSize: 40, fontFamily: F.bold, letterSpacing: ls(40, -2) },
  sub: { fontSize: 14, fontFamily: F.medium },
  week: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  day: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 8, borderRadius: 14 },
  dayLetter: { fontSize: 12, fontFamily: F.semibold },
  dayDot: { width: 8, height: 8, borderRadius: 4 },

  meta: { marginTop: 14, padding: 16, borderRadius: 20, borderWidth: 1, gap: 12 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  metaLabel: { fontSize: 14, fontFamily: F.regular },
  metaValue: { fontSize: 14, fontFamily: F.semibold },
  divider: { height: 1 },

  section: { fontSize: 18, fontFamily: F.bold, marginTop: 18 },
  hint: { fontSize: 13, fontFamily: F.regular, marginTop: 2 },
  empty: { fontSize: 14, fontFamily: F.regular, marginTop: 10 },
  history: { marginTop: 10, paddingVertical: 4, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  dayText: { flex: 1, fontSize: 15 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  tagText: { fontSize: 11, fontFamily: F.semibold },
});
