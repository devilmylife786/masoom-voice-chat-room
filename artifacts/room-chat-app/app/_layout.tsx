import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { RoomProvider } from '@/context/RoomContext';
import { MasoomProvider } from '@/context/MasoomContext';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="create-room" options={{ animation: 'slide_from_bottom', headerShown: false }} />
      <Stack.Screen name="quick-match" options={{ animation: 'slide_from_bottom', headerShown: false }} />
      <Stack.Screen name="private-chat" options={{ animation: 'slide_from_bottom', headerShown: false }} />
      <Stack.Screen name="room/[id]" options={{ animation: 'slide_from_right', headerShown: false }} />
      <Stack.Screen name="wallet" options={{ animation: 'slide_from_right', headerShown: false }} />
      <Stack.Screen name="settings" options={{ animation: 'slide_from_right', headerShown: false }} />
      <Stack.Screen name="admin-panel" options={{ animation: 'slide_from_right', headerShown: false }} />
      <Stack.Screen name="seller-panel" options={{ animation: 'slide_from_right', headerShown: false }} />
      <Stack.Screen name="edit-profile" options={{ animation: 'slide_from_bottom', headerShown: false }} />
      <Stack.Screen name="vip" options={{ animation: 'slide_from_right', headerShown: false }} />
      <Stack.Screen name="id-level" options={{ animation: 'slide_from_right', headerShown: false }} />
      <Stack.Screen name="family" options={{ animation: 'slide_from_right', headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView>
            <KeyboardProvider>
              <MasoomProvider>
                <RoomProvider>
                  <RootLayoutNav />
                </RoomProvider>
              </MasoomProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
