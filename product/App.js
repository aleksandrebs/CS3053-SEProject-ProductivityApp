import { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
// only the 5 weights the design uses (the package index would bundle all 18)
import { Inter_300Light } from '@expo-google-fonts/inter/300Light';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { setItem } from './src/storage';
import { ThemeProvider, useTheme } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import TimerScreen from './src/screens/TimerScreen';
import LeaderboardScreen from './src/screens/LeaderboardScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import RedeemScreen from './src/screens/RedeemScreen';
import StreakScreen from './src/screens/StreakScreen';
import StatsScreen from './src/screens/StatsScreen';
import BottomTabBar from './src/components/BottomTabBar';

export default function App() {
  // Inter is the font used in the Figma design
  const [fontsLoaded, fontError] = useFonts({
    Inter_300Light,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  if (!fontsLoaded && !fontError) return null; // if Inter fails, show the app with the system font

  return (
    <ThemeProvider>
      <AppScreens />
    </ThemeProvider>
  );
}

function AppScreens() {
  const { t } = useTheme();
  // status bar text: dark on the light theme, light on the dark theme
  const barStyle = t.dark ? 'light' : 'dark';

  // which screen we're on: 'login', 'signup' or 'main' (logged in)
  const [screen, setScreen] = useState('login');

  // tab inside the logged-in area: leaderboard | timer | redeem | stats | profile
  const [activeTab, setActiveTab] = useState('timer');

  // full-screen pages on top of the tabs (streak history, etc.)
  const [overlay, setOverlay] = useState(null);

  // login token from the backend, needed for routes like /streak
  const [token, setToken] = useState(null);

  async function handleLoginSuccess(accessToken) {
    setToken(accessToken);
    // TokenApi.js reads the token from here, so it has to be saved
    // before the timer screen opens and asks for the balance
    await setItem('access_token', accessToken);
    setActiveTab('timer');
    setOverlay(null);
    setScreen('main');
  }

  if (screen === 'main') {
    // timer stays mounted (just hidden) so it keeps running on other tabs
    return (
      <View style={[styles.main, { backgroundColor: t.bg }]}>
        <View
          style={[
            styles.page,
            (activeTab !== 'timer' || overlay) && styles.hidden,
          ]}
        >
          <TimerScreen
            token={token}
            onOpenStreak={() => setOverlay('streak')}
          />
        </View>

        {overlay === 'streak' ? (
          <View style={styles.page}>
            <StreakScreen onBack={() => setOverlay(null)} />
          </View>
        ) : (
          <>
            {activeTab === 'leaderboard' && <LeaderboardScreen />}
            {activeTab === 'redeem' && <RedeemScreen />}
            {activeTab === 'stats' && <StatsScreen />}
            {activeTab === 'profile' && (
              <ProfileScreen onOpenStreak={() => setOverlay('streak')} />
            )}
            <BottomTabBar activeTab={activeTab} onChangeTab={setActiveTab} />
          </>
        )}

        <StatusBar style={barStyle} />
      </View>
    );
  }

  if (screen === 'signup') {
    return (
      <>
        <SignUpScreen
          onSignUp={() => setScreen('login')}
          onBackToLogin={() => setScreen('login')}
        />
        <StatusBar style={barStyle} />
      </>
    );
  }

  return (
    <>
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        onCreateAccount={() => setScreen('signup')}
      />
      <StatusBar style={barStyle} />
    </>
  );
}

const styles = StyleSheet.create({
  main: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
});
