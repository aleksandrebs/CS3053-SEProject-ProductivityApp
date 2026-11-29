import { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import {
  getLeaderboard,
  getFriendRequests,
  searchUsers,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  getMe,
} from './TokenApi';
import { LinearGradient } from 'expo-linear-gradient';
import RingFill from '../components/RingFill';
import { CreditIcon, FlameIcon, SearchIcon } from '../components/Icons';
import { Avatar, Eyebrow, PageHeader, PrimaryButton, Segmented, SoftButton } from '../components/ui';
import { ACCENT, F, SHADOW, alpha, line, ls, useTheme } from '../theme';

function formatMinutes(mins) {
  const m = mins || 0;
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${String(rem).padStart(2, '0')}m` : `${h}h`;
}

const TABS = [
  { key: 'all', label: 'Everyone' },
  { key: 'friends', label: 'Friends' },
  { key: 'add', label: 'Add friends' },
];

// one ranking row (Figma "Rank/n")
function RankRow({ item, index, highlight }) {
  const { t } = useTheme();
  const label = item.username ? `@${item.username}` : item.name;
  const top = item.rank >= 1 && item.rank <= 3;
  return (
    <View
      style={[
        styles.row,
        { backgroundColor: t.surface, borderColor: line(t, 0.05), borderWidth: 1 },
        highlight && { backgroundColor: alpha(ACCENT.g2, 0.1), borderColor: alpha(ACCENT.g2, 0.5), borderWidth: 1.5 },
      ]}
    >
      {top ? (
        <LinearGradient colors={[ACCENT.g1, ACCENT.g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.rankBubble}>
          <Text style={[styles.rankText, { color: '#FFFFFF' }]}>{item.rank}</Text>
        </LinearGradient>
      ) : (
        <View style={[styles.rankBubble, { backgroundColor: t.track }]}>
          <Text style={[styles.rankText, { color: t.muted }]}>{item.rank ?? '—'}</Text>
        </View>
      )}
      <Avatar name={item.name || item.username} index={item.id} size={36} />
      <View style={styles.rowMain}>
        <Text style={[styles.rowName, { color: t.ink }]} numberOfLines={1}>
          {label}
          {highlight ? '  · you' : ''}
        </Text>
        <View style={styles.metaRow}>
          <CreditIcon size={12} />
          <Text style={[styles.meta, { color: t.muted }]}>{item.token_balance}  ·</Text>
          <FlameIcon size={12} />
          <Text style={[styles.meta, { color: t.muted }]} numberOfLines={1}>
            {item.current_streak} day streak
          </Text>
        </View>
      </View>
      <Text style={[styles.rowTime, { color: top || highlight ? ACCENT.g2 : t.ink }]}>
        {formatMinutes(item.total_study_time)}
      </Text>
    </View>
  );
}

// one person in "Add friends" (requests + search results)
function PersonRow({ name, username, colorKey, meta, children }) {
  const { t } = useTheme();
  return (
    <View style={[styles.row, styles.personRow, { backgroundColor: t.surface, borderColor: line(t, 0.05), borderWidth: 1 }]}>
      <Avatar name={name || username} index={colorKey} size={40} />
      <View style={styles.rowMain}>
        <Text style={[styles.rowName, { color: t.ink }]} numberOfLines={1}>
          {username ? `@${username}` : name}
        </Text>
        <Text style={[styles.meta, { color: t.muted }]} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      {children}
    </View>
  );
}

export default function LeaderboardScreen() {
  const [tab, setTab] = useState('all'); // all | friends | add
  const [items, setItems] = useState([]);
  const [myRank, setMyRank] = useState(null);
  const [me, setMe] = useState(null);
  const [incoming, setIncoming] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const loadBoard = useCallback(async (scope) => {
    const data = await getLeaderboard(scope);
    setItems(data.items || []);
    setMyRank(data.my_rank ?? null);
  }, []);

  const loadRequests = useCallback(async () => {
    const data = await getFriendRequests();
    setIncoming(data.incoming || []);
  }, []);

  const load = useCallback(async () => {
    setMessage('');
    try {
      const profile = await getMe();
      setMe(profile);
      if (tab === 'add') {
        await loadRequests();
      } else {
        await loadBoard(tab === 'friends' ? 'friends' : 'all');
      }
    } catch (e) {
      setMessage(e.message || 'Could not load leaderboard.');
    }
  }, [tab, loadBoard, loadRequests]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    if (tab === 'add' && query.trim()) {
      await runSearch(query);
    }
    setRefreshing(false);
  }

  async function runSearch(text) {
    const q = text.trim();
    setQuery(text);
    if (q.length < 1) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const data = await searchUsers(q);
      setSearchResults(data.items || []);
    } catch (e) {
      setMessage(e.message || 'Search failed.');
    } finally {
      setSearching(false);
    }
  }

  async function onAdd(userId) {
    setMessage('');
    try {
      await sendFriendRequest(userId);
      setMessage('Friend request sent.');
      await runSearch(query);
      await loadRequests();
    } catch (e) {
      setMessage(e.message || 'Could not send request.');
    }
  }

  async function onAccept(friendshipId) {
    try {
      await acceptFriendRequest(friendshipId);
      setMessage('Friend added.');
      await loadRequests();
    } catch (e) {
      setMessage(e.message || 'Could not accept.');
    }
  }

  async function onReject(friendshipId) {
    try {
      await rejectFriendRequest(friendshipId);
      await loadRequests();
    } catch (e) {
      setMessage(e.message || 'Could not reject.');
    }
  }

  function friendActionLabel(friendship) {
    if (!friendship) return 'Add';
    if (friendship.status === 'accepted') return 'Friends';
    if (friendship.status === 'pending' && friendship.direction === 'outgoing') return 'Pending';
    if (friendship.status === 'pending' && friendship.direction === 'incoming') return 'Accept';
    return 'Add';
  }

  const { t } = useTheme();
  const count = items.length;

  const listHeader = (
    <View>
      <PageHeader
        title="Leaderboard"
        sub="Ranked by study time"
        streak={me?.current_streak}
        credits={me?.token_balance}
      />
      <View style={{ height: 18 }} />
      <Segmented items={TABS} value={tab} onChange={setTab} />

      {tab !== 'add' && myRank ? (
        <View style={[styles.youCard, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
          <View style={styles.youText}>
            <Eyebrow>YOUR PLACE</Eyebrow>
            <Text style={[styles.youRank, { color: t.ink }]}>#{myRank}</Text>
            <View style={styles.youMeta}>
              <Text style={[styles.youMetaText, { color: t.muted }]}>
                {formatMinutes(me?.total_study_time)} ·
              </Text>
              <CreditIcon size={13} />
              <Text style={[styles.youMetaText, { color: t.muted }]}>{me?.token_balance ?? 0} ·</Text>
              <FlameIcon size={13} />
              <Text style={[styles.youMetaText, { color: t.muted }]}>{me?.current_streak ?? 0}</Text>
            </View>
          </View>
          {/* fuller ring = higher on the board */}
          <RingFill size={64} variant="emblem" frac={count ? (count - myRank + 1) / count : 0} />
        </View>
      ) : null}

      {message ? <Text style={[styles.message, { color: t.muted }]}>{message}</Text> : null}
      <View style={{ height: 14 }} />
    </View>
  );

  if (loading && items.length === 0 && tab !== 'add') {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator color={ACCENT.g2} />
      </View>
    );
  }

  if (tab === 'add') {
    return (
      <View style={[styles.container, { backgroundColor: t.bg }]}>
        <FlatList
          data={searchResults}
          keyExtractor={(item) => String(item.id)}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT.g2} />
          }
          ListHeaderComponent={
            <View>
              {listHeader}
              <View style={[styles.search, { backgroundColor: t.surface, borderColor: line(t, 0.08) }]}>
                <SearchIcon size={18} color={t.muted} />
                <TextInput
                  style={[styles.searchInput, { color: t.ink }]}
                  placeholder="Search name or username"
                  placeholderTextColor={alpha(t.muted, 0.7)}
                  value={query}
                  onChangeText={runSearch}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              {searching ? <ActivityIndicator color={ACCENT.g2} style={{ marginTop: 12 }} /> : null}

              {incoming.length > 0 ? (
                <View>
                  <Eyebrow size={13} spacing={4} style={styles.sectionTitle}>REQUESTS FOR YOU</Eyebrow>
                  <View style={styles.stack}>
                    {incoming.map((req, i) => (
                      <PersonRow
                        key={req.friendship_id}
                        name={req.user.name}
                        username={req.user.username}
                        colorKey={req.user.id}
                        meta={`${formatMinutes(req.user.total_study_time)} · ${req.user.token_balance} credits`}
                      >
                        <PrimaryButton label="Accept" size="small" onPress={() => onAccept(req.friendship_id)} />
                        <SoftButton label="No" onPress={() => onReject(req.friendship_id)} />
                      </PersonRow>
                    ))}
                  </View>
                </View>
              ) : null}

              <Eyebrow size={13} spacing={4} style={[styles.sectionTitle, { marginBottom: 8 }]}>
                SEARCH RESULTS
              </Eyebrow>
            </View>
          }
          ListEmptyComponent={
            <Text style={[styles.empty, { color: t.muted }]}>
              {!searching && query.trim() ? 'No users found.' : 'Type a name to find classmates.'}
            </Text>
          }
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item, index }) => {
            const label = friendActionLabel(item.friendship);
            const disabled = label === 'Friends' || label === 'Pending';
            return (
              <PersonRow
                name={item.name}
                username={item.username}
                colorKey={item.id}
                meta={`${formatMinutes(item.total_study_time)} · ${item.token_balance} credits · ${item.current_streak} streak`}
              >
                {label === 'Accept' ? (
                  <PrimaryButton
                    label="Accept"
                    size="small"
                    onPress={() => onAccept(item.friendship.friendship_id)}
                  />
                ) : disabled ? (
                  <SoftButton label={label} disabled />
                ) : (
                  <PrimaryButton label="Add" size="small" onPress={() => onAdd(item.id)} />
                )}
              </PersonRow>
            );
          }}
          contentContainerStyle={styles.list}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT.g2} />
        }
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: t.muted }]}>
            {tab === 'friends' ? 'Add friends to compare with them here.' : 'No one on the board yet.'}
          </Text>
        }
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item, index }) => (
          <RankRow item={item} index={index} highlight={me && item.id === me.id} />
        )}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

// sizes from the Figma "Board" and "Board · Add friends" frames
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  list: { paddingTop: 62, paddingHorizontal: 24, paddingBottom: 120 },

  youCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 14,
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 1,
    boxShadow: SHADOW.card,
  },
  youText: { flex: 1, gap: 2 },
  youRank: { fontSize: 40, fontFamily: F.bold, letterSpacing: ls(40, -2) },
  youMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  youMetaText: { fontSize: 13, fontFamily: F.medium },
  message: { fontSize: 14, fontFamily: F.regular, marginTop: 10 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 16,
    borderRadius: 18,
  },
  personRow: { paddingRight: 12 },
  rankBubble: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontSize: 13, fontFamily: F.bold },
  rowMain: { flex: 1, gap: 2 },
  rowName: { fontSize: 15, fontFamily: F.semibold },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { fontSize: 12, fontFamily: F.regular, flexShrink: 1 },
  rowTime: { fontSize: 15, fontFamily: F.bold },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 16, fontFamily: F.medium, padding: 0, outlineStyle: 'none' },
  sectionTitle: { marginTop: 20 },
  stack: { gap: 8, marginTop: 8 },
  empty: { fontSize: 14, fontFamily: F.regular, lineHeight: 20 },
});
