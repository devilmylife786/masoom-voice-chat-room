import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useMasoom } from '@/context/MasoomContext';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'react-native';

export default function EditProfile() {
  const colors = useColors(); const insets = useSafeAreaInsets(); const { profile, updateProfile } = useMasoom();
  const [name, setName] = useState(profile.name); const [bio, setBio] = useState(profile.bio); const [avatarUri, setAvatarUri] = useState(profile.avatarUri);
  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  }
  return <ScrollView style={[styles.page, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 30 }}><View style={styles.nav}><TouchableOpacity onPress={() => router.back()}><Feather name="x" size={22} color={colors.text} /></TouchableOpacity><Text style={[styles.title, { color: colors.text }]}>Edit Profile</Text><TouchableOpacity onPress={async () => { await updateProfile({ name: name.trim() || profile.name, bio, avatarUri }); router.back(); }}><Text style={{ color: colors.primary, fontWeight: '900' }}>Save</Text></TouchableOpacity></View><TouchableOpacity style={[styles.dp, { backgroundColor: colors.primary }]} onPress={pickPhoto}>{avatarUri ? <Image source={{ uri: avatarUri }} style={styles.dpImage} /> : <Text style={styles.dpText}>{name[0]?.toUpperCase() || 'M'}</Text>}<View style={styles.camera}><Feather name="camera" size={16} color="#fff" /></View></TouchableOpacity><TouchableOpacity onPress={pickPhoto}><Text style={[styles.change, { color: colors.primary }]}>Change profile picture</Text></TouchableOpacity><Text style={[styles.label, { color: colors.mutedForeground }]}>DISPLAY NAME</Text><TextInput value={name} onChangeText={setName} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]} placeholder="Your name" placeholderTextColor={colors.mutedForeground} /><Text style={[styles.label, { color: colors.mutedForeground }]}>BIO</Text><TextInput value={bio} onChangeText={setBio} multiline maxLength={120} style={[styles.bio, { color: colors.text, borderColor: colors.border, backgroundColor: colors.card }]} placeholder="Tell people about you" placeholderTextColor={colors.mutedForeground} /><Text style={{ color: colors.mutedForeground, textAlign: 'right' }}>{bio.length}/120</Text></ScrollView>;
}

const styles = StyleSheet.create({ page: { flex: 1, paddingHorizontal: 18 }, nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 }, title: { fontSize: 20, fontWeight: '900' }, dp: { width: 96, height: 96, borderRadius: 48, alignSelf: 'center', alignItems: 'center', justifyContent: 'center', overflow: 'visible' }, dpImage: { width: 96, height: 96, borderRadius: 48 }, dpText: { color: '#fff', fontSize: 40, fontWeight: '900' }, camera: { position: 'absolute', right: -1, bottom: 2, width: 30, height: 30, borderRadius: 15, backgroundColor: '#9b22e8', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#150428' }, change: { textAlign: 'center', fontWeight: '800', marginTop: 12, marginBottom: 28 }, label: { fontSize: 11, letterSpacing: 1.3, fontWeight: '800', marginTop: 14, marginBottom: 8 }, input: { borderWidth: 1, borderRadius: 14, padding: 14, fontSize: 16 }, bio: { borderWidth: 1, borderRadius: 14, padding: 14, minHeight: 110, textAlignVertical: 'top', fontSize: 15 } });