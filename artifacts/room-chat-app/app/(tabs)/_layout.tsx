import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  Text,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Feather } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function MyRoomTabIcon({ focused }: { focused: boolean }) {
  return (
    <View style={[styles.myRoomButton, focused && styles.myRoomButtonActive]}>
      <Feather name="mic" size={26} color="#ffffff" />
    </View>
  );
}

export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === 'ios';
  const isWeb = Platform.OS === 'web';

  const tabBarHeight = isWeb ? 84 : 64 + insets.bottom;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.tabInactive,
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: isIOS ? 'transparent' : '#1a0840',
          borderTopWidth: 1,
          borderTopColor: '#2a0d50',
          elevation: 0,
          height: tabBarHeight,
          paddingBottom: isWeb ? 34 : insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.3,
          marginTop: 2,
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView
              intensity={80}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          ) : isWeb ? (
            <View
              style={[StyleSheet.absoluteFill, { backgroundColor: '#1a0840' }]}
            />
          ) : null,
      }}
    >
      {/* Tab 1 — Home */}
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <Feather name="home" size={22} color={color} />
          ),
        }}
      />

      {/* Tab 2 — Square */}
      <Tabs.Screen
        name="square"
        options={{
          title: 'Square',
          tabBarIcon: ({ color }) => (
            <Feather name="grid" size={22} color={color} />
          ),
        }}
      />

      {/* Tab 3 — My Room (center raised button) */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'My Room',
          tabBarIcon: ({ focused }) => (
            <MyRoomTabIcon focused={focused} />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={[
              styles.myRoomLabel,
              { color: focused ? colors.primary : colors.tabInactive },
            ]}>
              My Room
            </Text>
          ),
        }}
      />

      {/* Tab 4 — Message */}
      <Tabs.Screen
        name="message"
        options={{
          title: 'Message',
          tabBarIcon: ({ color }) => (
            <Feather name="message-circle" size={22} color={color} />
          ),
        }}
      />

      {/* Tab 5 — Me */}
      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: ({ color }) => (
            <Feather name="user" size={22} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  myRoomButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#9b22e8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
    shadowColor: '#ff2d87',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 10,
    borderWidth: 3,
    borderColor: '#1a0840',
  },
  myRoomButtonActive: {
    backgroundColor: '#ff2d87',
    shadowColor: '#ff2d87',
    shadowOpacity: 0.9,
  },
  myRoomLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
    marginTop: 2,
  },
});
