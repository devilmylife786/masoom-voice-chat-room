import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useRooms, Message } from '@/context/RoomContext';
import * as Haptics from 'expo-haptics';

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function Bubble({ msg, colors }: { msg: Message; colors: any }) {
  const isMe = msg.sender === 'me';
  return (
    <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
      {!isMe && (
        <View style={[styles.avatar, { backgroundColor: '#c44aff' }]}>
          <Text style={styles.avatarText}>{msg.senderName[0].toUpperCase()}</Text>
        </View>
      )}
      <View style={[styles.bubble, { backgroundColor: isMe ? '#ff2d87' : '#250d4a' }]}>
        <Text style={styles.bubbleText}>{msg.text}</Text>
        <Text style={styles.timeText}>{formatTime(msg.timestamp)}</Text>
      </View>
    </View>
  );
}

export default function PrivateChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { privateChats, createPrivateChat, sendPrivateMessage, getPrivateChat } = useRooms();

  const [partnerName, setPartnerName] = useState('');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [starting, setStarting] = useState(false);
  const listRef = useRef<FlatList>(null);

  const topPadding = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPadding = Platform.OS === 'web' ? 34 : insets.bottom;

  const activeChat = activeChatId ? getPrivateChat(activeChatId) : null;
  const messages = activeChat?.messages ?? [];

  async function handleStart() {
    if (!partnerName.trim()) return;
    setStarting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const chat = await createPrivateChat(partnerName.trim());
    setActiveChatId(chat.id);
    setStarting(false);
  }

  async function handleSend() {
    if (!text.trim() || !activeChatId) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const msg = text.trim();
    setText('');
    await sendPrivateMessage(activeChatId, msg);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }

  // Landing screen - enter partner name
  if (!activeChat) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { paddingTop: topPadding, backgroundColor: colors.card }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
            <Feather name="x" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Private Chat</Text>
          <View style={{ width: 34 }} />
        </View>

        <View style={styles.landingBody}>
          <View style={[styles.lockCircle, { backgroundColor: colors.secondary }]}>
            <Feather name="lock" size={36} color="#fff" />
          </View>
          <Text style={[styles.landingTitle, { color: colors.text }]}>Start a Private Chat</Text>
          <Text style={[styles.landingSubtitle, { color: colors.mutedForeground }]}>
            Enter a username to start a private 1-on-1 conversation
          </Text>

          {/* Existing chats */}
          {privateChats.length > 0 && (
            <View style={[styles.recentSection, { width: '100%' }]}>
              <Text style={[styles.recentLabel, { color: colors.mutedForeground }]}>RECENT CHATS</Text>
              {privateChats.slice(0, 3).map((chat) => (
                <TouchableOpacity
                  key={chat.id}
                  onPress={() => setActiveChatId(chat.id)}
                  style={[styles.recentItem, { backgroundColor: colors.card, borderColor: colors.border }]}
                  activeOpacity={0.8}
                >
                  <View style={[styles.recentAvatar, { backgroundColor: '#c44aff' }]}>
                    <Text style={styles.avatarText}>{chat.partnerName[0].toUpperCase()}</Text>
                  </View>
                  <View style={styles.recentInfo}>
                    <Text style={[styles.recentName, { color: colors.text }]}>{chat.partnerName}</Text>
                    <Text style={[styles.recentLast, { color: colors.mutedForeground }]} numberOfLines={1}>
                      {chat.messages[chat.messages.length - 1]?.text ?? ''}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.inputRow}>
            <TextInput
              style={[styles.nameInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
              placeholder="Enter username..."
              placeholderTextColor={colors.mutedForeground}
              value={partnerName}
              onChangeText={setPartnerName}
              returnKeyType="go"
              onSubmitEditing={handleStart}
              autoCapitalize="words"
            />
            <TouchableOpacity
              onPress={handleStart}
              style={[styles.startBtn, { backgroundColor: partnerName.trim() ? colors.primary : colors.muted }]}
              activeOpacity={0.8}
              disabled={!partnerName.trim() || starting}
            >
              <Feather name="arrow-right" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  // Active chat view
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: colors.card }]}>
        <TouchableOpacity
          onPress={() => setActiveChatId(null)}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={[styles.partnerAvatar, { backgroundColor: '#c44aff' }]}>
          <Text style={styles.avatarText}>{activeChat.partnerName[0].toUpperCase()}</Text>
        </View>
        <View style={styles.headerInfo}>
          <Text style={[styles.partnerName, { color: colors.text }]}>{activeChat.partnerName}</Text>
          <Text style={[styles.onlineTag, { color: '#4ade80' }]}>● Online</Text>
        </View>
        <TouchableOpacity onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="x" size={20} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <Bubble msg={item} colors={colors} />}
          contentContainerStyle={styles.msgList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          showsVerticalScrollIndicator={false}
        />

        <View
          style={[
            styles.inputBar,
            { backgroundColor: colors.card, paddingBottom: bottomPadding + 12, borderTopColor: colors.border },
          ]}
        >
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.surface, color: colors.text }]}
            placeholder="Type a message..."
            placeholderTextColor={colors.mutedForeground}
            value={text}
            onChangeText={setText}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            multiline
          />
          <TouchableOpacity
            onPress={handleSend}
            style={[styles.sendBtn, { backgroundColor: text.trim() ? colors.primary : colors.muted }]}
            activeOpacity={0.8}
            disabled={!text.trim()}
          >
            <Feather name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 10,
  },
  backBtn: { padding: 6 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700' },
  headerInfo: { flex: 1 },
  partnerAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  partnerName: { fontSize: 16, fontWeight: '700' },
  onlineTag: { fontSize: 11, fontWeight: '600' },
  landingBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 18,
  },
  lockCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landingTitle: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  landingSubtitle: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  recentSection: { gap: 10 },
  recentLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  recentAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  recentInfo: { flex: 1 },
  recentName: { fontSize: 15, fontWeight: '600' },
  recentLast: { fontSize: 12, marginTop: 2 },
  inputRow: { flexDirection: 'row', gap: 10, width: '100%' },
  nameInput: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
  },
  startBtn: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  msgList: { padding: 12, gap: 12 },
  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, maxWidth: '80%' },
  msgRowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, gap: 4 },
  bubbleText: { color: '#fff', fontSize: 15, lineHeight: 21 },
  timeText: { color: 'rgba(255,255,255,0.6)', fontSize: 10 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 12,
    gap: 10,
    borderTopWidth: 1,
  },
  textInput: { flex: 1, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, maxHeight: 100 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  surface: {},
});
