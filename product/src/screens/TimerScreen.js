import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, AppState, Platform, ScrollView } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { getBalance, earnTokens, getStreak, checkInStreak, logStudySession } from './TokenApi';
import RingFill from '../components/RingFill';
import MinuteWheel from '../components/MinuteWheel';
import { CreditIcon, CupIcon, DoneCheckIcon, FlameIcon, TimerIcon, UpDownIcon } from '../components/Icons';
import PopupAlert from '../components/PopupAlert';
import {
    Chip,
    ChipText,
    OutlineButton,
    PageHeader,
    PrimaryButton,
    Segmented,
    TextButton,
} from '../components/ui';
import { ACCENT, F, alpha, line, ls, useTheme } from '../theme';

const DEFAULTS = { work: 25 * 60, break: 5 * 60 };
const MODES = [
    { key: 'work', label: 'Focus' },
    { key: 'break', label: 'Break' },
    { key: 'custom', label: 'Custom' },
];
const TOKEN_INTERVAL = 5 * 60; // 1 credit every 5 minutes
const RETRY_MS = 10000;
const IS_WEB = Platform.OS === 'web';
const RING = 284;
const DISC = RING - 44; // inner circle of the ring (Figma: 284 - 2*10 - 24)

if (!IS_WEB) {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }),
    });
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "Friday, 27 Nov"
function todayLabel() {
    const d = new Date();
    return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

// 14:10
function clock(date) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// 45 -> "45 min", 90 -> "1h 30m", 120 -> "2h"
function minutesLabel(m) {
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
}

// big clock in the ring: "24:57", or "1:29:59" for sessions of an hour or more
function clockText(secs, total) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = String(secs % 60).padStart(2, '0');
    if (total >= 3600) return `${h}:${String(m).padStart(2, '0')}:${s}`;
    return `${String(Math.floor(secs / 60)).padStart(2, '0')}:${s}`;
}

// 125 -> "2:05"
function minSec(secs) {
    const s = Math.max(0, Math.ceil(secs));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function TimerScreen({ onOpenStreak }) {
    useKeepAwake(); // phones: keep screen on; web: Wake Lock / no-op
    const { t } = useTheme();

    const [mode, setMode] = useState('work');
    const [endTime, setEndTime] = useState(null); // null = paused
    const [remaining, setRemaining] = useState(DEFAULTS.work); // seconds
    const [customMins, setCustomMins] = useState(10);
    const [tokens, setTokens] = useState(0);
    const [streak, setStreak] = useState(0); // days in a row
    const [startedAt, setStartedAt] = useState(null); // when this session started (for "Started at 14:10")
    const [done, setDone] = useState(null); // { credits, minutes, next } after a focus session finishes
    const [askSwitch, setAskSwitch] = useState(null); // mode the user tapped while a session was going
    const notifId = useRef(null);

    //all for the tokens (time and saving)
    const usedSecs = useRef(0); // total seconds the timer has been running (any mode)
    const lastTick = useRef(0); // timestamp of the previous tick while running
    const awarded = useRef(0); // tokens already counted from usedSecs
    const pending = useRef(0); // tokens earned but not saved to the server yet
    const saving = useRef(false);
    const lastTry = useRef(0);
    const sessionBase = useRef(0); // awarded.current when this session started ("+2 earned")

    // the focus run that is going on now (null = none), saved to history when it ends
    const run = useRef(null);

    function durationFor(m, mins = customMins) {
        if (m === 'custom') return mins * 60;
        return DEFAULTS[m];
    }

    useEffect(() => {
        if (!IS_WEB) {
            Notifications.requestPermissionsAsync();
        }
    }, []);

    // loads the saved balance and streak from the user's account when the screen is open
    useEffect(() => {
        getBalance()
            .then((r) => setTokens(r.token_balance))
            .catch((e) => console.warn('Could not load balance', e));
        getStreak()
            .then((r) => setStreak(r.current_streak))
            .catch((e) => console.warn('Could not load streak', e));
    }, []);

    // Recompute remaining time from the end timestamp instead of decrementing
    useEffect(() => {
        if (!endTime) return;

        const tick = () => {
            const now = Date.now();
            const secs = Math.max(0, Math.round((endTime - now) / 1000));
            setRemaining(secs);
            usedSecs.current += (now - lastTick.current) / 1000;
            lastTick.current = now;
            collectTokens();
            if (secs === 0) finish();
        };

        tick();
        const id = setInterval(tick, 250);
        const sub = AppState.addEventListener('change', (state) => {
            if (state === 'active') tick();
        });

        return () => {
            clearInterval(id);
            sub.remove();
        };
    }, [endTime]);

    // every 5 mins the user gets 1 token and is saved
    function collectTokens() {
        const earned = Math.floor(usedSecs.current / TOKEN_INTERVAL) - awarded.current;
        if (earned > 0) {
            awarded.current += earned;
            pending.current += earned;
            setTokens((t) => t + earned); // show it right away
        }
        saveTokens();
    }

    //send the pending tokens to the server (on the users account)
    async function saveTokens() {
        if (pending.current <= 0 || saving.current) return;
        if (Date.now() - lastTry.current < RETRY_MS) return;

        saving.current = true;
        lastTry.current = Date.now();
        const amount = Math.min(pending.current, 12);
        try {
            const r = await earnTokens(amount);
            pending.current -= amount;
            setTokens(r.token_balance + pending.current); // server balance + anything still unsaved
        } catch (e) {
            console.warn('Could not save tokens', e);
        } finally {
            saving.current = false;
        }
    }

    function notifTitle() {
        if (mode === 'work') return 'Focus done! Take a break.';
        if (mode === 'break') return 'Break over, back to work.';
        return "Time's up!";
    }

    async function start() {
        const end = Date.now() + remaining * 1000;
        lastTick.current = Date.now(); // so only time from now on counts towards tokens
        setEndTime(end);

        // first start of this session (not a resume after pause)
        if (remaining >= durationFor(mode)) {
            setStartedAt(new Date());
            sessionBase.current = awarded.current;
        }

        // a new focus run starts (breaks are not study time, so they are not saved)
        if (!run.current && mode !== 'break') {
            run.current = {
                startUsed: usedSecs.current,
                startAwarded: awarded.current,
                planned: Math.round(durationFor(mode) / 60),
            };
        }

        // starting the timer counts today for the streak
        checkInStreak()
            .then((r) => setStreak(r.current_streak))
            .catch((e) => console.warn('Could not update streak', e));

        // phone only — browsers don't support scheduled local notifications the same way
        if (!IS_WEB) {
            notifId.current = await Notifications.scheduleNotificationAsync({
                content: { title: notifTitle() },
                trigger: {
                    type: Notifications.SchedulableTriggerInputTypes.DATE,
                    date: new Date(end),
                },
            });
        }
    }

    async function pause() {
        setEndTime(null);
        if (!IS_WEB && notifId.current) {
            await Notifications.cancelScheduledNotificationAsync(notifId.current);
            notifId.current = null;
        }
    }

    // save the focus run to the study history: 'completed' or 'cancelled'
    function endRun(status) {
        const r = run.current;
        run.current = null;
        if (!r) return;

        const secs = Math.min(Math.round(usedSecs.current - r.startUsed), r.planned * 60);
        // ignore runs that were cancelled after a few seconds (misclicks)
        if (secs < 1 || (status === 'cancelled' && secs < 10)) return;

        logStudySession({
            planned_duration: r.planned,
            seconds_studied: secs,
            status,
            tokens_earned: awarded.current - r.startAwarded,
        }).catch((e) => console.warn('Could not save study session', e));
    }

    // "End": stop the run and put the clock back to the full time for this mode
    async function reset() {
        endRun('cancelled');
        await pause();
        setStartedAt(null);
        setRemaining(durationFor(mode));
    }

    function switchMode(next) {
        endRun('cancelled'); // does nothing if the run was already saved
        pause();
        setStartedAt(null);
        setMode(next);
        setRemaining(durationFor(next));
    }

    // Custom mode: the wheel inside the ring picks the length
    function pickCustomMins(mins) {
        if (endTime) return; // don't change length while running
        setCustomMins(mins);
        if (mode === 'custom') setRemaining(mins * 60);
    }

    function finish() {
        setEndTime(null);
        notifId.current = null; // notification already fired
        if (!IS_WEB) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        // timer reached 0 on a focus run, so it counts as completed
        if (mode !== 'break') {
            const r = run.current;
            setDone({
                credits: r ? awarded.current - r.startAwarded : 0,
                minutes: r ? r.planned : Math.round(durationFor(mode) / 60),
                next: mode === 'work' ? 'break' : 'work',
            });
            endRun('completed');
        }

        // same as before: focus -> break, break or custom -> focus
        if (mode === 'work') {
            switchMode('break');
        } else {
            switchMode('work');
        }
    }

    // tapping Focus / Break / Custom: switch right away, or pause first and ask if a session is going
    function onModePress(next) {
        if (next === mode) return;
        if (started) {
            if (running) pause();
            setAskSwitch(next);
        } else {
            switchMode(next);
        }
    }

    // "Start break" / "Start focus" on the Session complete screen (the next mode is already set)
    function startNext() {
        setDone(null);
        start();
    }

    function backToTimer() {
        setDone(null);
        switchMode('work');
    }

    const total = durationFor(mode);
    const running = endTime !== null;
    const started = running || remaining < total; // running, or paused mid-session
    const modeLabel = MODES.find((m) => m.key === mode).label;

    // ---------- Session complete
    if (done) {
        return (
            <ScrollView
                style={{ flex: 1, backgroundColor: t.bg }}
                contentContainerStyle={[styles.screen, { backgroundColor: t.bg }]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <RingFill size={220} frac={1} style={styles.doneRing}>
                    <DoneCheckIcon size={64} />
                    <Text style={styles.doneLabel}>Done</Text>
                </RingFill>
                <Text style={[styles.doneTitle, { color: t.ink }]}>Session complete!</Text>
                <Text style={[styles.doneSub, { color: t.muted }]}>
                    You focused for{' '}
                    {done.minutes < 60
                        ? `${done.minutes} ${done.minutes === 1 ? 'minute' : 'minutes'}`
                        : minutesLabel(done.minutes)}
                    . Nice work.
                </Text>

                <View style={[styles.reward, { backgroundColor: t.surface, borderColor: line(t, 0.06) }]}>
                    <View style={styles.stat}>
                        <View style={styles.statValueRow}>
                            <Text style={[styles.statValue, { color: ACCENT.g2 }]}>+{done.credits}</Text>
                            <CreditIcon size={22} />
                        </View>
                        <Text style={[styles.statLabel, { color: t.muted }]}>Credits earned</Text>
                    </View>
                    <View style={[styles.divider, { backgroundColor: line(t, 0.08) }]} />
                    <View style={styles.stat}>
                        <Text style={[styles.statValue, { color: t.ink }]}>{minutesLabel(done.minutes)}</Text>
                        <Text style={[styles.statLabel, { color: t.muted }]}>Focused</Text>
                    </View>
                    <View style={[styles.divider, { backgroundColor: line(t, 0.08) }]} />
                    <View style={styles.stat}>
                        <View style={[styles.statValueRow, { gap: 4 }]}>
                            <FlameIcon size={20} />
                            <Text style={[styles.statValue, { color: t.ink }]}>{streak}</Text>
                        </View>
                        <Text style={[styles.statLabel, { color: t.muted }]}>Day streak</Text>
                    </View>
                </View>

                <View style={[styles.upNext, { backgroundColor: alpha(t.track, 0.7) }]}>
                    {done.next === 'break' ? (
                        <CupIcon size={24} color={ACCENT.g2} />
                    ) : (
                        <TimerIcon size={24} color={ACCENT.g2} />
                    )}
                    <View style={styles.upNextText}>
                        <Text style={[styles.upNextTitle, { color: t.ink }]}>
                            {done.next === 'break' ? 'Up next: 5 min break' : 'Up next: 25 min focus'}
                        </Text>
                        <Text style={[styles.upNextSub, { color: t.muted }]}>
                            {done.next === 'break'
                                ? 'Stretch, drink water, look away from screens'
                                : 'Ready when you are'}
                        </Text>
                    </View>
                </View>

                <View style={styles.grow} />
                <PrimaryButton
                    label={done.next === 'break' ? 'Start break' : 'Start focus'}
                    onPress={startNext}
                    size="big"
                />
                <View style={{ height: 4 }} />
                <TextButton label="Back to timer" onPress={backToTimer} />
            </ScrollView>
        );
    }

    // ---------- Ready / Running / Paused
    const showWheel = mode === 'custom' && !started;
    const nextIn = TOKEN_INTERVAL - (usedSecs.current % TOKEN_INTERVAL);
    const earnable = Math.floor(total / TOKEN_INTERVAL);

    let title = 'Ready to focus?';
    let sub = todayLabel();
    if (started) {
        title = !running ? 'Paused' : mode === 'break' ? 'On a break' : 'Focusing';
        sub = startedAt ? `Started at ${clock(startedAt)}` : '';
    }

    return (
        <View style={{ flex: 1, backgroundColor: t.bg }}>
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={[styles.screen, { backgroundColor: t.bg }]}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                bounces
            >
                <PageHeader
                    title={title}
                    sub={sub}
                    streak={streak}
                    credits={tokens}
                    onPressStreak={onOpenStreak}
                    titleSpacing={-1}
                />

                <View style={{ height: 24 }} />
                <Segmented items={MODES} value={mode} onChange={onModePress} fontSize={15} dim={started} />
                <View style={{ height: 36 }} />

                <RingFill size={RING} frac={started ? (total - remaining) / total : 0}>
                    {showWheel ? (
                        <MinuteWheel value={customMins} onChange={pickCustomMins} size={DISC} />
                    ) : (
                        <>
                            <Text style={[styles.time, total >= 3600 && styles.timeLong, { color: t.ink }]}>
                                {clockText(remaining, total)}
                            </Text>
                            <Text style={[styles.timeSub, { color: t.ink }]}>
                                {started
                                    ? `left of ${minutesLabel(Math.round(total / 60))}`
                                    : `${modeLabel} · ${minutesLabel(Math.round(total / 60))}`}
                            </Text>
                        </>
                    )}
                </RingFill>

                <View style={{ height: 28 }} />
                {showWheel ? (
                    <>
                        <View style={styles.hint}>
                            <UpDownIcon size={14} color={t.muted} />
                            <Text style={[styles.hintText, { color: t.muted }]}>Scroll up or down to set the time</Text>
                        </View>
                        <View style={{ height: 12 }} />
                    </>
                ) : null}

                {started ? (
                    <Chip>
                        <ChipText>+{awarded.current - sessionBase.current}</ChipText>
                        <CreditIcon size={16} />
                        <ChipText>earned · next in {minSec(nextIn)}</ChipText>
                    </Chip>
                ) : (
                    <Chip>
                        <ChipText>Earn {earnable}</ChipText>
                        <CreditIcon size={16} />
                        <ChipText>· 1 every 5 min</ChipText>
                    </Chip>
                )}

                <View style={styles.grow} />

                {started ? (
                    <View style={styles.actions}>
                        <OutlineButton label="End" onPress={reset} style={styles.flex} />
                        <PrimaryButton
                            label={running ? 'Pause' : 'Resume'}
                            onPress={running ? pause : start}
                            size="big"
                            style={styles.flex}
                        />
                    </View>
                ) : (
                    <PrimaryButton
                        label={mode === 'break' ? 'Start break' : 'Start focus'}
                        onPress={start}
                        size="big"
                    />
                )}
            </ScrollView>

            <PopupAlert
                visible={askSwitch !== null}
                title={`Switch to ${askSwitch ? MODES.find((m) => m.key === askSwitch).label : ''}?`}
                message="Your timer is paused. Switching ends your current session."
                cancelLabel="Cancel"
                confirmLabel="Switch"
                onClose={() => setAskSwitch(null)}
                onConfirm={() => {
                    const next = askSwitch;
                    setAskSwitch(null);
                    switchMode(next);
                }}
            />
        </View>
    );
}

// sizes from the Figma timer frames (390 x 844)
const styles = StyleSheet.create({
    screen: {
        flexGrow: 1,
        alignItems: 'center',
        paddingTop: 62,
        paddingHorizontal: 24,
        // leave room under Start/Pause so the floating tab bar does not cover them
        paddingBottom: 130,
        minHeight: '100%',
    },
    grow: { flexGrow: 1, minHeight: 24 },
    flex: { flex: 1, flexBasis: 0 },
    time: { fontSize: 64, fontFamily: F.light, letterSpacing: ls(64, -2) },
    timeLong: { fontSize: 52, letterSpacing: ls(52, -2) }, // "1:29:59" must fit inside the ring
    timeSub: { fontSize: 14, fontFamily: F.semibold, opacity: 0.65, marginTop: 2 },
    hint: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    hintText: { fontSize: 13, fontFamily: F.medium },
    actions: { flexDirection: 'row', gap: 12, alignSelf: 'stretch' },

    doneRing: { marginTop: 12 },
    doneLabel: { fontSize: 15, fontFamily: F.semibold, color: '#FFFFFF', marginTop: 2 },
    doneTitle: { fontSize: 30, fontFamily: F.bold, letterSpacing: ls(30, -1), marginTop: 22 },
    doneSub: { fontSize: 16, fontFamily: F.regular, marginTop: 6 },
    reward: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        borderRadius: 24,
        borderWidth: 1,
        paddingVertical: 18,
        paddingHorizontal: 8,
        marginTop: 24,
    },
    stat: { flex: 1, alignItems: 'center', gap: 4 },
    statValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    statValue: { fontSize: 22, fontFamily: F.bold },
    statLabel: { fontSize: 13, fontFamily: F.regular },
    divider: { width: 1, height: 40 },
    upNext: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        gap: 12,
        borderRadius: 18,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginTop: 12,
    },
    upNextText: { flex: 1, gap: 2 },
    upNextTitle: { fontSize: 15, fontFamily: F.semibold },
    upNextSub: { fontSize: 13, fontFamily: F.regular },
});
