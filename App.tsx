import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import HomeScreen from './src/screens/HomeScreen';
import PlayerScreen from './src/screens/PlayerScreen';
import type { Tutorial } from './src/lib/search';
import catalog from './content/tutorials.json';
import OfflineBanner from './src/components/OfflineBanner';
import { useIsOnline } from './src/lib/online';

const TUTORIALS = catalog.tutorials as Tutorial[];
const CATEGORIES = catalog.categories as string[];

type Route = { name: 'home' } | { name: 'player'; tutorial: Tutorial; startAt: number };

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const online = useIsOnline();

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.root}>
          {!online ? <OfflineBanner /> : null}
          {route.name === 'home' ? (
            <HomeScreen
              tutorials={TUTORIALS}
              categories={CATEGORIES}
              onOpen={(tutorial, startAt) => setRoute({ name: 'player', tutorial, startAt })}
            />
          ) : (
            <PlayerScreen
              tutorial={route.tutorial}
              startAt={route.startAt}
              onBack={() => setRoute({ name: 'home' })}
            />
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  root: { flex: 1 },
});
