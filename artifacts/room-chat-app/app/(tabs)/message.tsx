import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';

export default function MessageScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const chats = [{ name: 'Masoom Team', text: 'Welcome to the community', color: '#ff2d87' }, { name: 'Alex', text: 'See you in the room!', color: '#9b22e8' }, { name: 'Jordan', text: 'That game was fun 🎉', color: '#3a86ff' }];
  return <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 100 }}><Text style={[styles.title, { color: colors.text }]}>Messages</Text><Text style={{ color: colors.mutedForeground, marginTop: 4, marginBottom: 20 }}>Your private conversations</Text>{chats.map((chat) => <TouchableOpacity key={chat.name} style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={() => router.push('/private-chat')}><View style={[styles.avatar, { backgroundColor: chat.color }]}><Text style={styles.initial}>{chat.name[0]}</Text></View><View style={{ flex: 1 }}><Text style={[styles.name, { color: colors.text }]}>{chat.name}</Text><Text style={{ color: colors.mutedForeground }}>{chat.text}</Text></View><Feather name="chevron-right" size={18} color={colors.mutedForeground} /></TouchableOpacity>)}<TouchableOpacity style={[styles.newChat, { backgroundColor: colors.primary }]} onPress={() => router.push('/private-chat')}><Feather name="message-circle" size={18} color="#fff" /><Text style={{ color: '#fff', fontWeight: '800' }}>Start a private chat</Text></TouchableOpacity></ScrollView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 }, title: { fontSize: 28, fontWeight: '900' }, row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1, borderRadius: 18, marginBottom: 10 }, avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }, initial: { color: '#fff', fontWeight: '900', fontSize: 18 }, name: { fontWeight: '800', fontSize: 15, marginBottom: 3 }, newChat: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, borderRadius: 24, padding: 15, marginTop: 10 },
});
