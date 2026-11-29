import { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { getRewards, redeemReward, getRedemptions } from './TokenApi';
import PopupAlert from '../components/PopupAlert';
import { CardIcon, CreditIcon, CroissantIcon, CupIcon } from '../components/Icons';
import { Eyebrow, PageHeader, PrimaryButton, SoftButton } from '../components/ui';
import { ACCENT, F, SHADOW, alpha, line, ls, useTheme } from '../theme';

// café rewards are mint, the Amex card is Amex blue
function rewardLook(item) {
  const key = `${item.slug || ''} ${item.name || ''}`.toLowerCase();
  if (key.includes('amex')) return { tag: 'AMEX', color: ACCENT.amex, Icon: CardIcon };
  if (key.includes('croissant')) return { tag: 'CAFÉ', color: ACCENT.g2, Icon: CroissantIcon };
  return { tag: 'CAFÉ', color: ACCENT.g2, Icon: CupIcon };
}

export default function RedeemScreen() {
  const [balance, setBalance] = useState(0);
  const [rewards, setRewards] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [alert, setAlert] = useState({ visible: false, title: '', message: '' });

  function showAlert(title, message) {
    setAlert({ visible: true, title, message });
  }

  const load = useCallback(async () => {
    const [catalog, past] = await Promise.all([getRewards(), getRedemptions()]);
    setBalance(catalog.token_balance ?? 0);
    setRewards(catalog.items || []);
    setHistory(past.items || []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await load();
      } catch (e) {
        if (!cancelled) showAlert('Could not load', e.message || 'Try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    try {
      await load();
    } catch (e) {
      showAlert('Could not refresh', e.message || 'Try again.');
    } finally {
      setRefreshing(false);
    }
  }

  async function onRedeem(reward) {
    if (busyId) return;
    if (balance < reward.token_cost) {
      showAlert(
        'Not enough credits',
        `You need ${reward.token_cost} credits for ${reward.name}. You have ${balance}.`
      );
      return;
    }

    setBusyId(reward.id);
    try {
      const result = await redeemReward(reward.id);
      setBalance(result.token_balance);
      await load();
      const code = result.redemption?.code || '';
      showAlert(
        'Redeemed',
        `${reward.name} is yours.\n\nShow this code:\n${code}`
      );
    } catch (e) {
      showAlert('Redeem failed', e.message || 'Could not redeem.');
    } finally {
      setBusyId(null);
    }
  }

  const { t } = useTheme();

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: t.bg }]}>
        <ActivityIndicator color={ACCENT.g2} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: t.bg }]}>
      <FlatList
        data={rewards}
        keyExtractor={(item) => String(item.id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT.g2} />
        }
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <PageHeader title="Redeem" sub="Café & Amex gift cards" credits={balance} />
            <View style={[styles.balance, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
              <View style={styles.balanceText}>
                <Eyebrow>YOUR CREDITS</Eyebrow>
                <Text style={[styles.balanceValue, { color: t.ink }]}>{balance}</Text>
                <Text style={[styles.balanceSub, { color: t.muted }]} numberOfLines={1}>
                  1 credit for every 5 minutes of focus
                </Text>
              </View>
              <CreditIcon size={64} />
            </View>
            <Eyebrow style={styles.section}>AVAILABLE</Eyebrow>
          </View>
        }
        ListEmptyComponent={<Text style={[styles.empty, { color: t.muted }]}>No rewards available.</Text>}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => {
          const canBuy = balance >= item.token_cost;
          const busy = busyId === item.id;
          const { tag, color, Icon } = rewardLook(item);
          const price = (
            <>
              <Text style={[styles.price, { color: canBuy ? '#FFFFFF' : t.muted }]}>
                {busy ? '…' : item.token_cost}
              </Text>
              <CreditIcon size={14} />
            </>
          );
          return (
            <View style={[styles.reward, { backgroundColor: t.surface, borderColor: line(t, 0.05) }]}>
              <View style={[styles.rewardIcon, { backgroundColor: alpha(color, 0.1) }]}>
                <Icon size={24} color={color} />
              </View>
              <View style={styles.rewardMain}>
                <View style={styles.rewardTitleRow}>
                  <Text style={[styles.rewardName, { color: t.ink }]}>{item.name}</Text>
                  <View style={[styles.tag, { backgroundColor: alpha(color, 0.1) }]}>
                    <Text style={[styles.tagText, { color }]}>{tag}</Text>
                  </View>
                </View>
                <Text style={[styles.rewardDesc, { color: t.muted }]} numberOfLines={1}>
                  {item.description}
                </Text>
              </View>
              {canBuy ? (
                <PrimaryButton size="small" onPress={() => onRedeem(item)} disabled={busy}>
                  {price}
                </PrimaryButton>
              ) : (
                <SoftButton onPress={() => onRedeem(item)}>{price}</SoftButton>
              )}
            </View>
          );
        }}
        ListFooterComponent={
          history.length > 0 ? (
            <View>
              <Eyebrow style={styles.section}>YOUR CODES</Eyebrow>
              <View style={styles.codes}>
                {history.map((row) => (
                  <View key={row.id} style={[styles.code, { backgroundColor: t.surface }]}>
                    <View style={styles.codeMain}>
                      <Text style={[styles.codeName, { color: t.ink }]}>{row.reward_name}</Text>
                      <Text style={styles.codeValue}>{row.code}</Text>
                    </View>
                    <Text style={[styles.codeCost, { color: t.muted }]}>{row.token_cost} credits</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null
        }
      />
      <PopupAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        onClose={() => setAlert({ visible: false, title: '', message: '' })}
      />
    </View>
  );
}

// sizes from the Figma "Redeem" frame
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  list: { paddingTop: 62, paddingHorizontal: 24, paddingBottom: 120 },

  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 18,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    boxShadow: SHADOW.card,
  },
  balanceText: { flex: 1, gap: 2, marginRight: -14 }, // text may use the gap next to the coin, like in Figma
  balanceValue: { fontSize: 44, fontFamily: F.bold, letterSpacing: ls(44, -2) },
  balanceSub: { fontSize: 13, fontFamily: F.medium },
  section: { marginTop: 20, marginBottom: 8 },

  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  rewardIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rewardMain: { flex: 1, gap: 3 },
  rewardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  rewardName: { fontSize: 15, fontFamily: F.semibold },
  tag: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  tagText: { fontSize: 9, fontFamily: F.bold, letterSpacing: ls(9, 6) },
  rewardDesc: { fontSize: 12, fontFamily: F.regular },
  price: { fontSize: 14, fontFamily: F.bold },

  codes: { gap: 8 },
  code: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: alpha(ACCENT.g2, 0.5),
  },
  codeMain: { flex: 1, gap: 2 },
  codeName: { fontSize: 14, fontFamily: F.semibold },
  codeValue: { fontSize: 17, fontFamily: F.bold, color: ACCENT.g2, letterSpacing: ls(17, 6) },
  codeCost: { fontSize: 12, fontFamily: F.regular },
  empty: { fontSize: 14, fontFamily: F.regular },
});
