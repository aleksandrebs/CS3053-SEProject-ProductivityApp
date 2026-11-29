import { View, StyleSheet } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useSvgId } from './Icons';
import { ACCENT, alpha, useTheme } from '../theme';

/*
  Ring + liquid fill, as designed in Figma:
  - outer ring: grey track + mint gradient arc that grows clockwise from the top
  - inside: a circle that fills with "liquid" (two waves) as `frac` goes 0 -> 1

  variant "timer":  ring 10px, 12px gap to the circle, white knob at the end of the arc
  variant "emblem": thinner ring (size / 14), no knob (small decorative version)
  variant "ring":   only the ring, no circle (profile picture, stats card)
*/
export default function RingFill({ size, frac = 0, variant = 'timer', children, style }) {
    const { t } = useTheme();
    const ringId = useSvgId('ring');
    const liquidId = useSvgId('liquid');
    const fullId = useSvgId('full');

    const f = Math.max(0, Math.min(1, frac));
    const thick =
        variant === 'timer' ? 10 : variant === 'emblem' ? Math.round(size / 14) : Math.max(6, Math.round(size / 16));
    const r = size / 2 - thick / 2; // middle of the ring stroke
    const circumference = 2 * Math.PI * r;
    const end = -Math.PI / 2 + f * 2 * Math.PI; // angle where the arc stops

    // inner circle
    const D = variant === 'timer' ? size - 2 * thick - 24 : size - 2 * thick - size * 0.12;
    const off = (size - D) / 2;
    const y = Math.max(D * (1 - f), 10); // liquid surface
    const a = D * 0.05; // wave height
    const backWave = `M0 ${y} Q ${D * 0.25} ${y - a} ${D * 0.5} ${y} T ${D} ${y} V ${D} H 0 Z`;
    const frontWave = `M0 ${y + a / 2} Q ${D * 0.25} ${y + a * 1.5} ${D * 0.5} ${y + a / 2} T ${D} ${y + a / 2} V ${D} H 0 Z`;

    const knob = thick + 10;

    return (
        <View style={[{ width: size, height: size }, style]}>
            {variant !== 'ring' ? (
                <View
                    style={{
                        position: 'absolute',
                        left: off,
                        top: off,
                        width: D,
                        height: D,
                        borderRadius: D / 2,
                        overflow: 'hidden',
                        backgroundColor: alpha(t.track, 0.6),
                    }}
                >
                    {f > 0 ? (
                        <Svg width={D} height={D}>
                            <Defs>
                                <LinearGradient id={liquidId} x1="0" y1="0" x2="0" y2="1">
                                    <Stop offset="0" stopColor={ACCENT.g1} />
                                    <Stop offset="1" stopColor={ACCENT.g2} />
                                </LinearGradient>
                                <LinearGradient id={fullId} x1="0" y1="0" x2="0" y2="1">
                                    <Stop offset="0" stopColor={ACCENT.g1} />
                                    <Stop offset="1" stopColor={ACCENT.g2} />
                                </LinearGradient>
                            </Defs>
                            {f >= 1 ? (
                                <Circle cx={D / 2} cy={D / 2} r={D / 2} fill={`url(#${fullId})`} />
                            ) : (
                                <>
                                    <Path d={backWave} fill={ACCENT.g1} fillOpacity={0.45} />
                                    <Path d={frontWave} fill={`url(#${liquidId})`} />
                                </>
                            )}
                        </Svg>
                    ) : null}
                </View>
            ) : null}

            <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
                <Defs>
                    <LinearGradient id={ringId} x1="0" y1="0" x2="1" y2="1">
                        <Stop offset="0" stopColor={ACCENT.g1} />
                        <Stop offset="1" stopColor={ACCENT.g2} />
                    </LinearGradient>
                </Defs>
                <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.track} strokeWidth={thick} fill="none" />
                {f > 0 ? (
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={r}
                        stroke={`url(#${ringId})`}
                        strokeWidth={thick}
                        fill="none"
                        strokeDasharray={f >= 1 ? undefined : `${circumference * f} ${circumference}`}
                        transform={`rotate(-90 ${size / 2} ${size / 2})`}
                    />
                ) : null}
                {/* rounded start of the arc (timer only, like the Figma cap) */}
                {variant === 'timer' && f > 0 && f < 1 ? (
                    <Circle cx={size / 2} cy={thick / 2} r={thick / 2} fill={ACCENT.g1} />
                ) : null}
            </Svg>

            {variant === 'timer' ? (
                <View
                    style={{
                        position: 'absolute',
                        width: knob,
                        height: knob,
                        borderRadius: knob / 2,
                        backgroundColor: '#FFFFFF',
                        left: size / 2 + r * Math.cos(end) - knob / 2,
                        top: size / 2 + r * Math.sin(end) - knob / 2,
                        boxShadow: '0px 2px 10px rgba(0,168,118,0.5)',
                    }}
                />
            ) : null}

            {children ? (
                <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="box-none">
                    {children}
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    center: { alignItems: 'center', justifyContent: 'center' },
});
