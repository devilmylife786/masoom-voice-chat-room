import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useRooms } from '@/context/RoomContext';
import * as Haptics from 'expo-haptics';

const ROOM_TOPICS = ['Music', 'Gaming', 'Sports', 'Tech', 'Art', 'Travel', 'Food', 'Movies'];

export default function CreateRoomScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { createRoom } = useRooms();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'public' | 'private'>('public');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [creating, setCreating] = useState(false);

  const topPadding = Platform.OS === 'web' ? 67 : insets.top;

  async function handleCreate() {
    if (!name.trim()) {
      Alert.alert('Room Name Required', 'Please enter a room name to continue.');
      return;
    }
    setCreating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const room = await createRoom(name.trim(), type, description.trim(), selectedTopic || undefined);
      router.replace({ pathname: '/room/[id]', params: { id: room.id } });
    } catch (_) {
      setCreating(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Feather name="x" size={22} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Create Room</Text>
        <TouchableOpacity
          onPress={handleCreate}
          style={[styles.createBtn, { backgroundColor: creating ? colors.muted : colors.primary }]}
          activeOpacity={0.8}
          disabled={creating}
        >
          <Text style={styles.createBtnText}>{creating ? 'Creating…' : 'Create'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Room Name */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>ROOM NAME *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            placeholder="Enter room name..."
            placeholderTextColor={colors.mutedForeground}
            value={name}
            onChangeText={setName}
            maxLength={40}
            returnKeyType="next"
          />
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>DESCRIPTION</Text>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            placeholder="What's this room about?"
            placeholderTextColor={colors.mutedForeground}
            value={description}
            onChangeText={setDescription}
            maxLength={120}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Room Type */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>ROOM TYPE</Text>
          <View style={styles.typeRow}>
            {(['public', 'private'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setType(t)}
                style={[
                  styles.typeBtn,
                  {
                    backgroundColor: type === t ? colors.primary : colors.card,
                    borderColor: type === t ? colors.primary : colors.border,
                  },
                ]}
                activeOpacity={0.8}
              >
                <Feather
                  name={t === 'public' ? 'globe' : 'lock'}
                  size={16}
                  color={type === t ? '#fff' : colors.mutedForeground}
                />
                <Text style={[styles.typeBtnText, { color: type === t ? '#fff' : colors.mutedForeground }]}>
                  {t === 'public' ? 'Public' : 'Private'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.typeHint, { color: colors.mutedForeground }]}>
            {type === 'public'
              ? 'Anyone can discover and join your room'
              : 'Only people with the link can join'}
          </Text>
        </View>

        {/* Topic */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.mutedForeground }]}>TOPIC</Text>
          <View style={styles.topicsGrid}>
            {ROOM_TOPICS.map((topic) => (
              <TouchableOpacity
                key={topic}
                onPress={() => setSelectedTopic(selectedTopic === topic ? '' : topic)}
                style={[
                  styles.topicChip,
                  {
                    backgroundColor: selectedTopic === topic ? colors.secondary : colors.card,
                    borderColor: selectedTopic === topic ? colors.secondary : colors.border,
                  },
                ]}
                activeOpacity={0.8}
              >
                <Text style={[styles.topicChipText, { color: selectedTopic === topic ? '#fff' : colors.mutedForeground }]}>
                  {topic}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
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
    gap: 12,
  },
  backBtn: { padding: 6 },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700' },
  createBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
  },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  scrollContent: { padding: 20, gap: 24 },
  section: { gap: 10 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 14,
  },
  typeBtnText: { fontWeight: '600', fontSize: 14 },
  typeHint: { fontSize: 12, marginTop: 4 },
  topicsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  topicChip: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  topicChipText: { fontSize: 13, fontWeight: '600' },
});
