import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

export default function SquareScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const posts = ['https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500', 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=500', 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500', 'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=500', 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=500', 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=500'];
  return <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 100 }}><View style={styles.header}><View><Text style={[styles.title, { color: colors.text }]}>Square</Text><Text style={{ color: colors.mutedForeground }}>Moments from the Masoom community</Text></View><TouchableOpacity onPress={() => alert('Post composer coming next')}><Text style={{ color: colors.primary, fontWeight: '800' }}>+ Post</Text></TouchableOpacity></View><View style={styles.grid}>{posts.map((uri, i) => <TouchableOpacity key={uri} style={styles.post} onPress={() => alert(`Moment ${i + 1}`)}><Image source={{ uri }} style={styles.image} /><View style={styles.overlay}><Text style={styles.likes}>♡ {120 + i * 17}</Text></View></TouchableOpacity>)}</View></ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 14 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }, title: { fontSize: 27, fontWeight: '900' }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 }, post: { width: '32.3%', aspectRatio: 1, borderRadius: 8, overflow: 'hidden' }, image: { width: '100%', height: '100%' }, overlay: { position: 'absolute', bottom: 5, left: 6 }, likes: { color: '#fff', fontWeight: '700', textShadowColor: '#000', textShadowRadius: 4 },
});
