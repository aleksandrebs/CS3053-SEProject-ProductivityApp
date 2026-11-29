import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { getStudyStats, getStudyHistory } from './TokenApi';
import RingFill from '../components/RingFill';
import { CreditIcon, FlameIcon } from '../components/Icons';
import { Card, Eyebrow, PageHeader } from '../components/ui';
import { ACCENT, F, SHADOW, alpha, line, ls, useTheme } from '../theme';

// 95 -> "1m 35s", 1500 -> "25m", 4800 -> "1h 20m"
function formatDuration(secs) {
  const s = Math.max(0, Math.round(secs || 0));
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  const rest = s % 60;
  return rest > 0 && m < 10 ? `${m}m ${rest}s` : `${m}m`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "Fri, Nov 27 · 14:10"
function formatWhen(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()} · ${hh}:${mm}`;
}

function dayLetter(isoDay) {
  // noon so the date doesn't move to another day in any time zone
  const d = new Date(isoDay + 'T12:00:00');
  return DAYS[d.getDay()].slice(0, 2);
}

export default function StatsScreen() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setError('');
    try {
      const [s, h] = await Promise.all([getStudyStats(), getStudyHistory(50)]);
      setStats(s);
      setHistory(h.items || []);
    } catch (e) {
      setError(e.message || 'Could not load your stats.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function refresh() {
    setRefreshing(true);
    load();
  }


  const { t } = useTheme();

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator color={ACCENT.g2} />
      </View>
    );
  }

  const days = stats?.last_7_days || [];
  const maxDay = Math.max(1, ...days.map((d) => d.seconds));
  const today = stats?.today_seconds || 0;

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={ACCENT.g2} />}
      >
        <PageHeader title="Stats" sub="Your study time" streak={stats?.current_streak ?? 0} />

        {error ? <Text style={[styles.error]}>{error}</Text> : null}

        {/* today + week + all time + streak */}
        <View style={[styles.hero, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
          <View style={styles.heroTop}>
            <View>
              <Eyebrow>TODAY</Eyebrow>
              <Text style={[styles.heroValue, { color: t.ink }]}>{formatDuration(today)}</Text>
            </View>
            {/* today compared with your best day this week */}
            <RingFill size={58} variant="ring" frac={today / maxDay} />
          </View>
          <View style={styles.heroRow}>
            <HeroStat label="This week" value={formatDuration(stats?.week_seconds)} />
            <HeroStat label="All time" value={formatDuration(stats?.total_seconds)} />
            <HeroStat label="Streak" value={String(stats?.current_streak ?? 0)} flame />
          </View>
        </View>

        {/* small stat cards */}
        <View style={styles.gridRow}>
          <StatCard label="Sessions done" value={stats?.sessions_completed ?? 0} />
          <StatCard label="Completion rate" value={`${stats?.completion_rate ?? 0}%`} />
        </View>
        <View style={styles.gridRow}>
          <StatCard label="Average session" value={formatDuration(stats?.average_seconds)} />
          <StatCard label="Longest session" value={formatDuration(stats?.longest_seconds)} />
        </View>

        {/* last 7 days bar chart */}
        <Card style={styles.chartCard}>
          <Eyebrow>LAST 7 DAYS</Eyebrow>
          <View style={styles.chart}>
            {days.map((d, i) => {
              const isToday = i === days.length - 1;
              const height = d.seconds > 0 ? Math.max(8, (d.seconds / maxDay) * 86) : 4;
              return (
                <View key={d.day} style={styles.barCol}>
                  <Text
                    style={[
                      styles.barValue,
                      { color: isToday ? ACCENT.g2 : t.muted, fontFamily: isToday ? F.bold : F.regular },
                    ]}
                  >
                    {d.seconds > 0 ? formatDuration(d.seconds) : ' '}
                  </Text>
                  {isToday && d.seconds > 0 ? (
                    <LinearGradient
                      colors={[ACCENT.g1, ACCENT.g2]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={[styles.bar, { height }]}
                    />
                  ) : (
                    <View style={[styles.bar, { height, backgroundColor: d.seconds > 0 ? t.chartBar : t.track }]} />
                  )}
                  <Text
                    style={[
                      styles.barDay,
                      { color: isToday ? ACCENT.g2 : t.muted, fontFamily: isToday ? F.bold : F.semibold },
                    ]}
                  >
                    {dayLetter(d.day)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* past sessions */}
        <Eyebrow style={styles.section}>HISTORY</Eyebrow>
        {history.length === 0 ? (
          <Text style={[styles.empty, { color: t.muted }]}>
            No sessions yet. Start a focus session on the timer and it will show up here.
          </Text>
        ) : (
          <View style={styles.historyList}>
            {history.map((s) => {
              const done = s.status === 'completed';
              return (
                <Card key={s.id} style={styles.item}>
                  <View style={styles.itemTop}>
                    <Text style={[styles.itemWhen, { color: t.ink }]}>{formatWhen(s.start_time)}</Text>
                    <Text style={[styles.itemTime, { color: t.ink }]}>{formatDuration(s.seconds_studied)}</Text>
                  </View>
                  <View style={styles.itemBottom}>
                    <View
                      style={[styles.pill, { backgroundColor: done ? alpha(ACCENT.g2, 0.12) : t.track }]}
                    >
                      <Text style={[styles.pillText, { color: done ? ACCENT.g2 : t.muted }]}>
                        {done ? 'Completed' : 'Cancelled'}
                      </Text>
                    </View>
                    <View style={styles.itemMetaRow}>
                      <Text style={[styles.itemMeta, { color: t.muted }]}>
                        planned {s.planned_duration} min · +{s.tokens_earned}
                      </Text>
                      <CreditIcon size={13} />
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function HeroStat({ label, value, flame }) {
  const { t } = useTheme();
  return (
    <View style={styles.heroStat}>
      <Text style={[styles.heroStatLabel, { color: t.muted }]}>{label}</Text>
      <View style={styles.heroStatValueRow}>
        {flame ? <FlameIcon size={16} /> : null}
        <Text style={[styles.heroStatValue, { color: t.ink }]}>{value}</Text>
      </View>
    </View>
  );
}

function StatCard({ label, value }) {
  const { t } = useTheme();
  return (
    <Card style={styles.statCard}>
      <Text style={[styles.statLabel, { color: t.muted }]}>{label}</Text>
      <Text style={[styles.statValue, { color: t.ink }]}>{value}</Text>
    </Card>
  );
}

// sizes from the Figma "Stats" frame
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingTop: 62, paddingHorizontal: 24, paddingBottom: 120 },
  error: { color: '#C1121F', fontSize: 14, fontFamily: F.regular, marginTop: 12 },

  hero: {
    marginTop: 18,
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 1,
    gap: 14,
    boxShadow: SHADOW.card,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroValue: { fontSize: 38, fontFamily: F.bold, letterSpacing: ls(38, -2) },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between' },
  heroStat: { gap: 2 },
  heroStatLabel: { fontSize: 12, fontFamily: F.medium },
  heroStatValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroStatValue: { fontSize: 17, fontFamily: F.semibold },

  gridRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  statCard: { flex: 1, paddingVertical: 14, gap: 4 },
  statLabel: { fontSize: 12, fontFamily: F.medium },
  statValue: { fontSize: 22, fontFamily: F.bold, letterSpacing: ls(22, -1) },

  chartCard: { marginTop: 10, gap: 12 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  barValue: { fontSize: 9 },
  bar: { width: 22, borderRadius: 7 },
  barDay: { fontSize: 12 },

  section: { marginTop: 14, marginBottom: 8 },
  empty: { fontSize: 14, fontFamily: F.regular, lineHeight: 20 },
  historyList: { gap: 10 },
  item: { paddingVertical: 14, gap: 8 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemWhen: { fontSize: 15, fontFamily: F.semibold },
  itemTime: { fontSize: 17, fontFamily: F.bold },
  itemBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontSize: 12, fontFamily: F.semibold },
  itemMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  itemMeta: { fontSize: 13, fontFamily: F.regular },
});
