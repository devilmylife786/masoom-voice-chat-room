import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useRooms } from '@/context/RoomContext';
import * as Haptics from 'expo-haptics';

const GLOBAL_ROOMS = [
  { name: 'Global Lounge', description: 'Chat with people from around the world' },
  { name: 'Night Owls', description: 'Late night conversations for everyone' },
  { name: 'Music Vibes', description: 'Talk about your favorite songs and artists' },
  { name: 'Random Talk', description: 'Chat about anything and everything' },
];

export default function QuickMatchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { rooms, createRoom, joinRoom } = useRooms();

  const [phase, setPhase] = useState<'searching' | 'found' | 'joining'>('searching');
  const [matchedRoom, setMatchedRoom] = useState<{ id: string; name: string; members: number } | null>(null);
  const pulseAnim = new Animated.Value(1);

  const topPadding = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPadding = Platform.OS === 'web' ? 34 : insets.bottom;

  useEffect(() => {
    // Pulse animation
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    pulse.start();

    // Simulate searching then matching
    const timer = setTimeout(async () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      let room: { id: string; name: string; members: number };
      if (rooms.length > 0) {
        // Pick a random existing public room
        const publicRooms = rooms.filter((r) => r.type === 'public');
        const pick = publicRooms.length > 0
          ? publicRooms[Math.floor(Math.random() * publicRooms.length)]
          : rooms[0];
        room = { id: pick.id, name: pick.name, members: pick.members };
      } else {
        // Create a default global lounge
        const preset = GLOBAL_ROOMS[Math.floor(Math.random() * GLOBAL_ROOMS.length)];
        const created = await createRoom(preset.name, 'public', preset.description);
        room = { id: created.id, name: created.name, members: created.members };
      }
      setMatchedRoom(room);
      setPhase('found');
      pulse.stop();
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  async function handleJoin() {
    if (!matchedRoom) return;
    setPhase('joining');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await joinRoom(matchedRoom.id);
    router.replace({ pathname: '/room/[id]', params: { id: matchedRoom.id } });
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Feather name="x" size={22} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Quick Match</Text>
        <View style={{ width: 34 }} />
      </View>

      <View style={styles.body}>
        {phase === 'searching' && (
          <>
            <Animated.View style={[styles.pulseRing, { transform: [{ scale: pulseAnim }], borderColor: colors.primary }]} />
            <View style={[styles.radarIcon, { backgroundColor: colors.primary }]}>
              <Feather name="radio" size={36} color="#fff" />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>Finding a match…</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              Searching for active rooms near you
            </Text>
            <View style={styles.dots}>
              {[0, 1, 2].map((i) => (
                <View key={i} style={[styles.dot, { backgroundColor: colors.primary }]} />
              ))}
            </View>
          </>
        )}

        {phase === 'found' && matchedRoom && (
          <>
            <View style={[styles.matchCard, { backgroundColor: colors.card, borderColor: colors.primary }]}>
              <View style={[styles.matchAvatar, { backgroundColor: colors.secondary }]}>
                <Feather name="users" size={32} color="#fff" />
              </View>
              <View style={styles.matchTag}>
                <Feather name="check-circle" size={14} color={colors.primary} />
                <Text style={[styles.matchTagText, { color: colors.primary }]}>Match Found!</Text>
              </View>
              <Text style={[styles.matchRoomName, { color: colors.text }]}>{matchedRoom.name}</Text>
              <Text style={[styles.matchMembers, { color: colors.mutedForeground }]}>
                {matchedRoom.members} member{matchedRoom.members !== 1 ? 's' : ''} online
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleJoin}
              style={[styles.joinBtn, { backgroundColor: colors.primary }]}
              activeOpacity={0.85}
            >
              <Text style={styles.joinBtnText}>
                Join Room
              </Text>
              <Feather name="arrow-right" size={18} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
              <Text style={[styles.skipText, { color: colors.mutedForeground }]}>Skip this match</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backBtn: { padding: 6 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 20,
  },
  pulseRing: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 3,
    opacity: 0.3,
  },
  radarIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  matchCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 28,
    alignItems: 'center',
    gap: 12,
  },
  matchAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  matchTagText: { fontSize: 13, fontWeight: '700' },
  matchRoomName: { fontSize: 20, fontWeight: '800', textAlign: 'center' },
  matchMembers: { fontSize: 14 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 32,
    width: '100%',
    justifyContent: 'center',
  },
  joinBtnText: { color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 0.5 },
  skipText: { fontSize: 14, textDecorationLine: 'underline' },
});
