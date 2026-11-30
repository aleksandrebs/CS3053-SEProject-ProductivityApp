import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ACCENT } from '../theme';

// Each gradient needs its own id. On web the timer screen stays mounted but hidden,
// and a gradient defined inside a hidden <svg> would not paint anywhere else.
export function useSvgId(prefix) {
    return prefix + useId().replace(/[^a-zA-Z0-9]/g, '');
}

// Same SVG paths as the icons in the Figma design (24x24 grid unless noted).

export function TrophyIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M8 4h8v5a4 4 0 0 1-8 0V4z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
            <Path
                d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4v4h-4z"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function TimerIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={13} r={8} stroke={color} strokeWidth={2} />
            <Path d="M12 9v4l3 2M9 2h6" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

export function GiftIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x={3} y={8} width={18} height={4} rx={1} stroke={color} strokeWidth={2} />
            <Path
                d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13M12 8C10 4 6 4 6 6.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"
                stroke={color}
                strokeWidth={2}
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function StatsIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M5 20v-7M12 20V5M19 20v-10M3 21h18" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        </Svg>
    );
}

export function PersonIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={8} r={4} stroke={color} strokeWidth={2} />
            <Path d="M4 21c0-4 4-6 8-6s8 2 8 6" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
    );
}

// password field: show / hide
export function EyeIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
                stroke={color}
                strokeWidth={2}
                strokeLinejoin="round"
            />
            <Circle cx={12} cy={12} r={3} stroke={color} strokeWidth={2} />
        </Svg>
    );
}

export function EyeOffIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M3 3l18 18M10.5 10.6A3 3 0 0 0 13.4 13.5M9.9 5.1A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 3.8M6.1 6.2C3.7 7.8 2 12 2 12s3.5 7 10 7c1.4 0 2.7-.3 3.9-.7"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

// orange flame used for streaks
export function FlameIcon({ size = 16 }) {
    const id = useSvgId('flame');
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#FFB347" />
                    <Stop offset="1" stopColor="#FF5A36" />
                </LinearGradient>
            </Defs>
            <Path
                d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-5 3-6.5.2 2 1 3.2 2.3 3.8C11 8 10.5 5 12 2z"
                fill={`url(#${id})`}
            />
        </Svg>
    );
}

// mint coin with a "C" = 1 credit (96x96 grid)
export function CreditIcon({ size = 16 }) {
    const id = useSvgId('coin');
    return (
        <Svg width={size} height={size} viewBox="0 0 96 96" fill="none">
            <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor={ACCENT.g1} />
                    <Stop offset="1" stopColor={ACCENT.g2} />
                </LinearGradient>
            </Defs>
            <Circle cx={48} cy={48} r={44} fill={`url(#${id})`} />
            <Circle cx={48} cy={48} r={34} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={4} />
            <Path d="M60 36.5a17 17 0 1 0 0 23" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" />
        </Svg>
    );
}

export function SearchIcon({ size = 18, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx={11} cy={11} r={7} stroke={color} strokeWidth={2} />
            <Path d="M20 20l-4-4" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
    );
}

export function ChevronRightIcon({ size = 20, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M9 5l7 7-7 7" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

export function ChevronLeftIcon({ size = 22, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M15 5l-7 7 7 7" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

export function MoonIcon({ size = 24, color = ACCENT.moon }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill={color} />
        </Svg>
    );
}

export function CupIcon({ size = 24, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3"
                stroke={color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

export function CroissantIcon({ size = 24, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M3 15c1.5-6 16.5-6 18 0-3 2.5-15 2.5-18 0z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
            <Path d="M9 10.5l1 5M15 10.5l-1 5M12 10v6" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
    );
}

export function CardIcon({ size = 24, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x={3} y={5.5} width={18} height={13} rx={2.5} stroke={color} strokeWidth={2} />
            <Path d="M3 10h18M7 15h4" stroke={color} strokeWidth={2} strokeLinecap="round" />
        </Svg>
    );
}

export function CheckIcon({ size = 16, color, strokeWidth = 2.6 }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M6 12.5l4 4 8-9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

// big tick shown in the finished timer
export function DoneCheckIcon({ size = 64 }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M5 12.5l4.5 4.5L19 7.5" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

// tick inside a soft circle (streak history rows)
export function CheckCircleIcon({ size = 22, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={12} r={9} fill={color} fillOpacity={0.14} />
            <Path d="M8 12.5l2.7 2.7L16 9.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

export function UpDownIcon({ size = 14, color }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M7 9l5-5 5 5M7 15l5 5 5-5" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
    );
}

// white stopwatch drawn on the mint app icon (log in / sign up)
export function AppGlyph({ size = 36 }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Circle cx={12} cy={13.5} r={8} stroke="#FFFFFF" strokeWidth={2.2} />
            <Path
                d="M12 9.5v4l2.8 1.8M9.5 2.5h5M19 6l1.5-1.5"
                stroke="#FFFFFF"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
    );
}

