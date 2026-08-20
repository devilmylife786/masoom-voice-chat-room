import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useMasoom } from '@/context/MasoomContext';

export default function AgoraLiveRoom() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { agoraSettings } = useMasoom();
  const configured = Boolean(agoraSettings.appId && agoraSettings.token);

  return <View style={[styles.page, { backgroundColor: colors.background, paddingTop: insets.top + 12 }]}>
    <View style={styles.nav}><TouchableOpacity onPress={() => router.back()}><Feather name="arrow-left" size={22} color={colors.text} /></TouchableOpacity><Text style={[styles.title, { color: colors.text }]}>Agora Live Room</Text><TouchableOpacity onPress={() => router.push('/settings')}><Feather name="settings" size={21} color={colors.primary} /></TouchableOpacity></View>
    <View style={[styles.hero, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.icon, { backgroundColor: colors.primary }]}><Feather name="radio" size={30} color="#fff" /></View>
      <Text style={[styles.heroTitle, { color: colors.text }]}>{configured ? 'Ready to go live' : 'Agora is not configured'}</Text>
      <Text style={[styles.description, { color: colors.mutedForeground }]}>{configured ? 'This room will use the App ID and Token saved in Agora Settings.' : 'Add your Agora App ID and Token in Settings before starting a live room.'}</Text>
      <View style={[styles.status, { backgroundColor: configured ? '#00c89622' : '#f59e0b22' }]}><View style={[styles.dot, { backgroundColor: configured ? '#00c896' : '#f59e0b' }]} /><Text style={{ color: configured ? '#00c896' : '#f59e0b', fontWeight: '800' }}>{configured ? 'Credentials saved' : 'Setup required'}</Text></View>
      {configured && <View style={[styles.credential, { backgroundColor: colors.surface }]}><Text style={{ color: colors.mutedForeground, fontSize: 11 }}>APP ID</Text><Text style={{ color: colors.text, fontWeight: '800' }}>{agoraSettings.appId}</Text><Text style={{ color: colors.mutedForeground, fontSize: 11, marginTop: 12 }}>TOKEN</Text><Text style={{ color: colors.text, fontWeight: '800' }}>••••••••••••••••</Text></View>}
      <TouchableOpacity style={[styles.primary, { backgroundColor: colors.primary }]} onPress={() => configured ? alert(`Agora Live Room starting with App ID ${agoraSettings.appId}`) : router.push('/settings')}><Feather name={configured ? 'play' : 'settings'} size={18} color="#fff" /><Text style={styles.primaryText}>{configured ? 'Start Agora Live Room' : 'Open Agora Settings'}</Text></TouchableOpacity>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 16 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  title: { fontSize: 20, fontWeight: '900' },
  hero: { borderWidth: 1, borderRadius: 24, padding: 24, alignItems: 'center' },
  icon: { width: 70, height: 70, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  heroTitle: { fontSize: 23, fontWeight: '900', textAlign: 'center' },
  description: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 16, paddingHorizontal: 13, paddingVertical: 8, marginTop: 18 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  credential: { alignSelf: 'stretch', borderRadius: 14, padding: 14, marginTop: 18 },
  primary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'stretch', borderRadius: 22, paddingVertical: 14, marginTop: 20 },
  primaryText: { color: '#fff', fontWeight: '900' },
});