import { useEffect, useState } from 'react';
import { View, Text, Pressable, TextInput, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ACCENT, AVATAR_COLORS, F, SHADOW, alpha, line, ls, useTheme } from '../theme';
import { AppGlyph, CreditIcon, EyeIcon, EyeOffIcon, FlameIcon } from './Icons';
import { getBalance, getStreak } from '../screens/TokenApi';

// ---------- header with the streak + credits badges

export function Badge({ icon, text, onPress }) {
    const { t } = useTheme();
    const Wrap = onPress ? Pressable : View;
    return (
        <Wrap
            onPress={onPress}
            style={[styles.badge, { backgroundColor: t.surface, borderColor: line(t, 0.08) }]}
        >
            {icon}
            <Text style={[styles.badgeText, { color: t.ink }]}>{text}</Text>
        </Wrap>
    );
}

// loads streak + credits when a screen does not already have them
function useBadgeData(skip) {
    const [data, setData] = useState({ streak: null, credits: null });
    useEffect(() => {
        if (skip) return;
        Promise.all([getStreak(), getBalance()])
            .then(([s, b]) => setData({ streak: s.current_streak, credits: b.token_balance }))
            .catch(() => {});
    }, [skip]);
    return data;
}

export function HeaderBadges({ streak, credits, onPressStreak }) {
    // a screen can pass one or both numbers; anything missing is loaded here
    const loaded = useBadgeData(streak !== undefined && credits !== undefined);
    const s = streak !== undefined ? streak : loaded.streak;
    const c = credits !== undefined ? credits : loaded.credits;
    return (
        <View style={styles.badges}>
            <Badge icon={<FlameIcon size={16} />} text={String(s ?? 0)} onPress={onPressStreak} />
            <Badge icon={<CreditIcon size={16} />} text={String(c ?? 0)} />
        </View>
    );
}

// title + small grey line on the left, badges on the right
export function PageHeader({ title, sub, streak, credits, onPressStreak, titleSpacing = -2 }) {
    const { t } = useTheme();
    return (
        <View style={styles.header}>
            <View style={styles.headerText}>
                <Text style={[styles.title, { color: t.ink, letterSpacing: ls(26, titleSpacing) }]}>{title}</Text>
                {sub ? <Text style={[styles.sub, { color: t.muted }]}>{sub}</Text> : null}
            </View>
            <HeaderBadges streak={streak} credits={credits} onPressStreak={onPressStreak} />
        </View>
    );
}

// ---------- segmented control (Everyone / Friends / Add friends, Focus / Break / Custom)

export function Segmented({ items, value, onChange, fontSize = 14, dim = false }) {
    // dim = greyed look while a session runs; taps still work (the timer asks before switching)
    const { t } = useTheme();
    return (
        <View style={[styles.seg, { backgroundColor: t.track }, dim && { opacity: 0.5 }]}>
            {items.map((it) => {
                const on = it.key === value;
                return (
                    <Pressable
                        key={it.key}
                        onPress={() => onChange(it.key)}
                        style={[styles.segItem, on && { backgroundColor: t.segOn, boxShadow: SHADOW.pill }]}
                    >
                        <Text
                            style={{
                                fontSize,
                                fontFamily: on ? F.semibold : F.medium,
                                color: on ? t.ink : t.muted,
                            }}
                        >
                            {it.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

// ---------- cards, labels, chips

export function Card({ style, children }) {
    const { t } = useTheme();
    return (
        <View style={[styles.card, { backgroundColor: t.surface, borderColor: line(t, 0.06) }, style]}>
            {children}
        </View>
    );
}

// small grey caps label, e.g. "YOUR CREDITS"
export function Eyebrow({ children, size = 12, spacing = 6, style }) {
    const { t } = useTheme();
    return (
        <Text
            style={[
                { fontSize: size, fontFamily: F.semibold, color: t.muted, letterSpacing: ls(size, spacing) },
                style,
            ]}
        >
            {children}
        </Text>
    );
}

// mint pill under the timer, e.g. "Earn 5 (coin) · 1 every 5 min"
export function Chip({ children }) {
    const { t } = useTheme();
    return (
        <View style={[styles.chip, { backgroundColor: alpha(ACCENT.g2, t.dark ? 0.16 : 0.12) }]}>{children}</View>
    );
}

export function ChipText({ children }) {
    const { t } = useTheme();
    return <Text style={[styles.chipText, { color: alpha(t.dark ? '#FFFFFF' : t.ink, 0.85) }]}>{children}</Text>;
}

// ---------- buttons

// mint gradient pill. size "big" (timer), "normal", or "small" (inside list rows)
export function PrimaryButton({ label, onPress, disabled, size = 'normal', style, children }) {
    const small = size === 'small';
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={[
                styles.btnBase,
                {
                    boxShadow: small ? SHADOW.small : size === 'big' ? SHADOW.primaryBig : SHADOW.primary,
                    alignSelf: small ? 'auto' : 'stretch',
                },
                disabled && { opacity: 0.6 },
                style,
            ]}
        >
            <LinearGradient
                colors={[ACCENT.g1, ACCENT.g2]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.btnInner, small ? styles.btnSmall : styles.btnNormal]}
            >
                {children || (
                    <Text style={[styles.btnText, small && styles.btnTextSmall, { color: '#FFFFFF' }]}>{label}</Text>
                )}
            </LinearGradient>
        </Pressable>
    );
}

export function OutlineButton({ label, onPress, style }) {
    const { t } = useTheme();
    return (
        <Pressable
            onPress={onPress}
            style={[
                styles.btnBase,
                styles.btnNormal,
                styles.btnInner,
                // 1.5px border is drawn inside in Figma, so take it off the padding to keep the same height
                { backgroundColor: t.surface, borderWidth: 1.5, borderColor: line(t, 0.12), paddingVertical: 15.5 },
                style,
            ]}
        >
            <Text style={[styles.btnText, { color: t.ink }]}>{label}</Text>
        </Pressable>
    );
}

// grey pill used for "No", "Friends", "Pending"
export function SoftButton({ label, onPress, disabled, children }) {
    const { t } = useTheme();
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            style={[styles.btnBase, styles.btnInner, styles.btnSmall, { backgroundColor: t.track }]}
        >
            {children || <Text style={[styles.btnTextSmall, { color: t.muted }]}>{label}</Text>}
        </Pressable>
    );
}

// plain grey text button, e.g. "Back to timer"
export function TextButton({ label, onPress }) {
    const { t } = useTheme();
    return (
        <Pressable onPress={onPress} style={styles.textBtn}>
            <Text style={{ fontSize: 15, fontFamily: F.semibold, color: t.muted }}>{label}</Text>
        </Pressable>
    );
}

// "New here?  Create an account"
export function LinkLine({ text, link, onPress }) {
    const { t } = useTheme();
    return (
        <Pressable onPress={onPress} style={styles.linkLine}>
            <Text style={{ fontSize: 15, fontFamily: F.regular, color: t.muted }}>{text}</Text>
            <Text style={{ fontSize: 15, fontFamily: F.semibold, color: ACCENT.g2 }}>{link}</Text>
        </Pressable>
    );
}

// ---------- form input with a label above it

export function Field({ label, style, labelGap = 8, secureTextEntry, ...inputProps }) {
    const { t } = useTheme();
    const [revealed, setRevealed] = useState(false);
    // password fields pass secureTextEntry — show a reveal button on the right
    const isPassword = secureTextEntry === true;

    return (
        <View style={style}>
            <Text style={[styles.fieldLabel, { color: t.muted, marginBottom: labelGap }]}>{label}</Text>
            <View style={styles.inputWrap}>
                <TextInput
                    placeholderTextColor={alpha(t.muted, 0.7)}
                    style={[
                        styles.input,
                        isPassword && styles.inputWithToggle,
                        { backgroundColor: t.surface, borderColor: line(t, 0.08), color: t.ink },
                    ]}
                    secureTextEntry={isPassword ? !revealed : secureTextEntry}
                    {...inputProps}
                />
                {isPassword ? (
                    <Pressable
                        onPress={() => setRevealed((v) => !v)}
                        hitSlop={8}
                        style={styles.eyeBtn}
                        accessibilityRole="button"
                        accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
                    >
                        {revealed ? (
                            <EyeOffIcon size={20} color={t.muted} />
                        ) : (
                            <EyeIcon size={20} color={t.muted} />
                        )}
                    </Pressable>
                ) : null}
            </View>
        </View>
    );
}

// ---------- mint app icon with a stopwatch (log in / sign up)

export function AppIcon({ size }) {
    return (
        <View
            style={{
                width: size,
                height: size,
                alignSelf: 'flex-start',
                borderRadius: size * 0.28,
                boxShadow: '0px 10px 24px rgba(0,168,118,0.3)',
            }}
        >
            <LinearGradient
                colors={[ACCENT.g1, ACCENT.g2]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                    width: size,
                    height: size,
                    borderRadius: size * 0.28,
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <AppGlyph size={size * 0.5} />
            </LinearGradient>
        </View>
    );
}

// ---------- avatar with initials

export function initialsOf(name) {
    return (name || '?')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('') || '?';
}

export function Avatar({ name, index = 0, size = 40 }) {
    return (
        <View
            style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            <Text style={{ fontSize: size * 0.36, fontFamily: F.bold, color: 'rgba(14,26,23,0.75)' }}>
                {initialsOf(name)}
            </Text>
        </View>
    );
}

// ---------- on/off switch (dark mode)

export function Toggle({ value, onChange }) {
    const { t } = useTheme();
    return (
        <Pressable
            onPress={() => onChange(!value)}
            accessibilityRole="switch"
            accessibilityState={{ checked: value }}
            style={[
                styles.toggle,
                { backgroundColor: value ? ACCENT.g2 : t.track, alignItems: value ? 'flex-end' : 'flex-start' },
            ]}
        >
            <View style={styles.toggleKnob} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', alignSelf: 'stretch' },
    headerText: { gap: 2, flexShrink: 1 },
    title: { fontSize: 26, fontFamily: F.bold },
    sub: { fontSize: 14, fontFamily: F.regular },
    badges: { flexDirection: 'row', gap: 8 },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 999,
        borderWidth: 1,
    },
    badgeText: { fontSize: 15, fontFamily: F.semibold },

    seg: { flexDirection: 'row', padding: 4, borderRadius: 999, gap: 4, alignSelf: 'stretch' },
    segItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 999 },

    card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 10 },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
    },
    chipText: { fontSize: 14, fontFamily: F.semibold },

    btnBase: { borderRadius: 999 },
    btnInner: { borderRadius: 999, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 },
    btnNormal: { paddingVertical: 17, paddingHorizontal: 14 },
    btnSmall: { paddingVertical: 9, paddingHorizontal: 14 },
    btnText: { fontSize: 17, fontFamily: F.semibold },
    btnTextSmall: { fontSize: 14, fontFamily: F.semibold },
    textBtn: { paddingVertical: 10, alignItems: 'center', alignSelf: 'stretch' },
    linkLine: { flexDirection: 'row', gap: 4, paddingVertical: 12, alignSelf: 'flex-start' },

    fieldLabel: { fontSize: 13, fontFamily: F.semibold },
    inputWrap: { position: 'relative', justifyContent: 'center' },
    input: {
        borderRadius: 14,
        borderWidth: 1,
        paddingHorizontal: 16,
        paddingVertical: 14.5,
        fontSize: 16,
        fontFamily: F.medium,
        outlineStyle: 'none', // web: no blue focus ring (not in the design)
    },
    inputWithToggle: { paddingRight: 48 },
    eyeBtn: {
        position: 'absolute',
        right: 14,
        top: 0,
        bottom: 0,
        justifyContent: 'center',
    },

    toggle: { width: 50, height: 30, borderRadius: 999, padding: 3, justifyContent: 'center' },
    toggleKnob: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
        boxShadow: '0px 1px 3px rgba(0,0,0,0.15)',
    },
});
