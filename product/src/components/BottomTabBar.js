import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { ACCENT, F, alpha, useTheme } from '../theme';
import { GiftIcon, PersonIcon, StatsIcon, TimerIcon, TrophyIcon } from './Icons';

const TABS = [
    { key: 'leaderboard', label: 'Board', Icon: TrophyIcon },
    { key: 'timer', label: 'Timer', Icon: TimerIcon },
    { key: 'redeem', label: 'Redeem', Icon: GiftIcon },
    { key: 'stats', label: 'Stats', Icon: StatsIcon },
    { key: 'profile', label: 'Profile', Icon: PersonIcon },
];

// "Nav bar" component in Figma (Theme = Light / Dark)
export default function BottomTabBar({ activeTab, onChangeTab }) {
    const { t } = useTheme();
    const c = t.dark
        ? { bg: alpha('#16201D', 0.94), border: 'rgba(255,255,255,0.08)', shadow: 'rgba(0,0,0,0.45)',
            on: '#3DDC97', onLabel: '#FFFFFF', off: '#7E9690', pill: alpha(ACCENT.g2, 0.2) }
        : { bg: 'rgba(255,255,255,0.88)', border: 'rgba(255,255,255,0.6)', shadow: 'rgba(0,0,0,0.12)',
            on: ACCENT.g2, onLabel: t.ink, off: '#8A8A8A', pill: alpha(ACCENT.g2, 0.1) };

    return (
        <View style={styles.wrap} pointerEvents="box-none">
            <View style={[styles.shadow, { boxShadow: `0px 8px 16px ${c.shadow}` }]}>
                <View
                    style={[
                        styles.shell,
                        { borderColor: c.border },
                        // browsers: frosted glass like the BlurView on phones
                        Platform.OS === 'web' && { backdropFilter: 'blur(20px)' },
                    ]}
                >
                    {Platform.OS !== 'web' ? (
                        <BlurView intensity={40} tint={t.dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
                    ) : null}
                    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} />
                    <View style={styles.row}>
                        {TABS.map(({ key, label, Icon }) => {
                            const active = activeTab === key;
                            return (
                                <Pressable key={key} style={styles.tab} onPress={() => onChangeTab(key)}>
                                    <View style={[styles.pill, active && { backgroundColor: c.pill }]}>
                                        <Icon size={20} color={active ? c.on : c.off} />
                                        <Text style={[styles.label, { color: active ? c.onLabel : c.off }]}>
                                            {label}
                                        </Text>
                                    </View>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingBottom: 26,
    },
    shadow: { width: '100%', maxWidth: 400, borderRadius: 999 },
    shell: { borderRadius: 999, overflow: 'hidden', borderWidth: 1 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 6 }, // + 1px border = Figma 7
    tab: { flex: 1 },
    pill: { alignItems: 'center', gap: 2, paddingVertical: 6, paddingHorizontal: 4, borderRadius: 999 },
    label: { fontSize: 10, fontFamily: F.semibold },
});
