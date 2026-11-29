import { useEffect, useRef } from 'react';
import { Animated, View, Text, StyleSheet, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { F, alpha, ls, useTheme } from '../theme';

// Choices on the wheel: 5 min to 5 hours in steps of 5
export const WHEEL_VALUES = Array.from({ length: 60 }, (_, i) => (i + 1) * 5);

const ITEM = 56; // height of one row
const IS_WEB = Platform.OS === 'web';

// 45 -> [45], 90 -> [1, h, 30], 120 -> [2, h]   ("min" is drawn separately)
function parts(m) {
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h === 0) return [[String(m), 'num']];
    if (r === 0) return [[String(h), 'num'], ['h', 'unit']];
    return [[String(h), 'num'], ['h', 'unit'], [String(r).padStart(2, '0'), 'num']];
}
const hasMin = (m) => m % 60 !== 0 || m < 60; // "2h" has no minutes part

// size of the soft pill around the picked value (after the 2x scale)
function pill(m) {
    let w = 0;
    for (const [text, kind] of parts(m)) w += kind === 'num' ? text.length * 35 : 24 + 6;
    const minW = hasMin(m) ? 6 + 30 : 0; // gap + "min"
    return { width: Math.max(110, w + minW + 28), shift: minW / 2 }; // 14px each side keeps "1h 20 min" inside the circle
}

function nearestIndex(value) {
    let best = 0;
    WHEEL_VALUES.forEach((v, i) => {
        if (Math.abs(v - value) < Math.abs(WHEEL_VALUES[best] - value)) best = i;
    });
    return best;
}

/*
  "Wheel inside the ring" from Figma (Custom mode):
  the picked value is big inside a soft pill with "min",
  the values above/below get smaller and fainter.
  Each row is ONE text that only scales and fades, so nothing doubles up while scrolling.
*/
export default function MinuteWheel({ value, onChange, size = 240 }) {
    const { t } = useTheme();
    const start = nearestIndex(value);
    const scrollY = useRef(new Animated.Value(start * ITEM)).current;
    const ref = useRef(null);
    const current = useRef(start);
    const settle = useRef(null);
    const pad = (size - ITEM) / 2;

    // open on the current value
    useEffect(() => {
        const id = setTimeout(() => ref.current?.scrollTo({ y: start * ITEM, animated: false }), 0);
        return () => {
            clearTimeout(id);
            clearTimeout(settle.current);
        };
    }, []);

    function pick(y, snap) {
        const i = Math.max(0, Math.min(WHEEL_VALUES.length - 1, Math.round(y / ITEM)));
        if (i !== current.current) {
            current.current = i;
            if (!IS_WEB) Haptics.selectionAsync().catch(() => {});
            onChange(WHEEL_VALUES[i]);
        }
        if (snap) ref.current?.scrollTo({ y: i * ITEM, animated: true });
    }

    const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: !IS_WEB,
        listener: (e) => {
            const y = e.nativeEvent.contentOffset.y;
            pick(y, false);
            // browsers have no "momentum end" event, so snap after scrolling stops
            if (IS_WEB) {
                clearTimeout(settle.current);
                settle.current = setTimeout(() => pick(y, true), 120);
            }
        },
    });

    const p = pill(value);

    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
            {/* soft pill behind the picked value */}
            <View
                style={[
                    styles.pill,
                    {
                        width: p.width,
                        left: (size - p.width) / 2 + p.shift,
                        top: (size - 77) / 2,
                        backgroundColor: alpha(t.surface, 0.75),
                    },
                ]}
            />
            <Animated.ScrollView
                ref={ref}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM}
                decelerationRate="fast"
                scrollEventThrottle={16}
                onScroll={onScroll}
                onMomentumScrollEnd={(e) => pick(e.nativeEvent.contentOffset.y, false)}
                contentContainerStyle={{ paddingVertical: pad }}
                nestedScrollEnabled
            >
                {WHEEL_VALUES.map((v, i) => {
                    const inputRange = [-3, -2, -1, 0, 1, 2, 3].map((d) => (i + d) * ITEM);
                    const scale = scrollY.interpolate({
                        inputRange,
                        outputRange: [22 / 30, 22 / 30, 1, 2, 1, 22 / 30, 22 / 30],
                        extrapolate: 'clamp',
                    });
                    const translateY = scrollY.interpolate({
                        inputRange,
                        outputRange: [-40, -20, 0, 0, 0, 20, 40],
                        extrapolate: 'clamp',
                    });
                    const opacity = scrollY.interpolate({
                        inputRange,
                        outputRange: [0, 0.18, 0.35, 1, 0.35, 0.18, 0],
                        extrapolate: 'clamp',
                    });
                    const minOpacity = scrollY.interpolate({
                        inputRange,
                        outputRange: [0, 0, 0, 1, 0, 0, 0],
                        extrapolate: 'clamp',
                    });
                    return (
                        <View key={v} style={styles.row}>
                            <Animated.View style={[styles.value, { opacity, transform: [{ translateY }, { scale }] }]}>
                                {parts(v).map(([text, kind], k) => (
                                    <Text
                                        key={k}
                                        style={kind === 'num' ? [styles.num, { color: t.ink }] : [styles.hour, { color: t.ink }]}
                                    >
                                        {text}
                                    </Text>
                                ))}
                                {hasMin(v) ? (
                                    <Animated.Text style={[styles.unit, styles.min, { color: t.muted, opacity: minOpacity }]}>
                                        min
                                    </Animated.Text>
                                ) : null}
                            </Animated.View>
                        </View>
                    );
                })}
            </Animated.ScrollView>
        </View>
    );
}

// sizes are half of the Figma sizes because the picked row is scaled 2x (60px number / 18px unit)
const styles = StyleSheet.create({
    pill: {
        position: 'absolute',
        height: 77,
        borderRadius: 18,
        boxShadow: '0px 2px 8px rgba(0,0,0,0.06)',
    },
    row: { height: ITEM, alignItems: 'center', justifyContent: 'center' },
    value: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
    num: { fontSize: 30, fontFamily: F.light, letterSpacing: ls(30, -2) },
    unit: { fontSize: 9, fontFamily: F.semibold },
    hour: { fontSize: 21, fontFamily: F.light }, // same thin font as the numbers, ~70% size, so "1h 20" reads as one
    // "min" hangs to the right so the number itself never moves
    min: { position: 'absolute', left: '100%', marginLeft: 3, bottom: 6 },
});
