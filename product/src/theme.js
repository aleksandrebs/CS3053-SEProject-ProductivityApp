import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getItem, setItem } from './storage';

// Colours from the Figma file "Productivity App – Timer v2 (Mint + Credits)".
// light = Fresh Mint, dark = Mint Night
const LIGHT = {
    dark: false,
    bg: '#F3F6F5',
    surface: '#FFFFFF',
    ink: '#0E1A17',
    muted: '#6B7C77',
    track: '#E1E8E5',
    segOn: '#FFFFFF', // selected pill in a segmented control
    chartBar: '#CFE0D9',
    inkRgb: '14,26,23', // ink as r,g,b for see-through lines and borders
};

const DARK = {
    dark: true,
    bg: '#0C1412',
    surface: '#151F1C',
    ink: '#FFFFFF',
    muted: '#8FA39C',
    track: '#22302C',
    segOn: '#2C3A36',
    chartBar: '#2C3D37',
    inkRgb: '255,255,255',
};

// same in both themes
export const ACCENT = {
    g1: '#7BE0B5', // gradient start
    g2: '#00A876', // gradient end / mint text
    orange: '#FF7A2F', // streak page accent
    flameTile: '#FF8A3D',
    amex: '#006FCF',
    moon: '#5B6CFF',
};

export const AVATAR_COLORS = ['#FFD6C9', '#CFE3FF', '#E5D4F5', '#D3F2E4', '#FFE7B3', '#D9E4E0'];

// Inter, loaded in App.js with @expo-google-fonts/inter
export const F = {
    light: 'Inter_300Light',
    regular: 'Inter_400Regular',
    medium: 'Inter_500Medium',
    semibold: 'Inter_600SemiBold',
    bold: 'Inter_700Bold',
};

// '#00A876', 0.12 -> 'rgba(0,168,118,0.12)'
export function alpha(hex, a) {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
}

// Figma letter spacing is a % of the font size
export const ls = (size, percent) => (size * percent) / 100;

// shadows used in the design
export const SHADOW = {
    card: '0px 6px 18px rgba(0,0,0,0.06)',
    primary: '0px 6px 16px rgba(0,168,118,0.3)',
    primaryBig: '0px 8px 20px rgba(0,168,118,0.35)',
    small: '0px 4px 12px rgba(0,168,118,0.3)',
    pill: '0px 2px 6px rgba(0,0,0,0.08)',
};

const ThemeContext = createContext({ t: LIGHT, setDarkMode: () => {} });

export function ThemeProvider({ children }) {
    const [dark, setDark] = useState(false);
    const [ready, setReady] = useState(false);

    // remember the choice on this device
    useEffect(() => {
        getItem('dark_mode')
            .then((v) => setDark(v === '1'))
            .catch(() => {})
            .finally(() => setReady(true));
    }, []);

    const value = useMemo(
        () => ({
            t: dark ? DARK : LIGHT,
            setDarkMode: (on) => {
                setDark(on);
                setItem('dark_mode', on ? '1' : '0').catch(() => {});
            },
        }),
        [dark]
    );

    // wait for the saved choice so dark mode doesn't flash light first
    if (!ready) return null;
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// border colour: ink at a small opacity (works in light and dark)
export const line = (t, a) => `rgba(${t.inkRgb},${a})`;
