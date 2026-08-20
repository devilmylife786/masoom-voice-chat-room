import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useRooms, Room } from '@/context/RoomContext';
import * as Haptics from 'expo-haptics';

const SECTIONS = ['PEOPLE', 'ROOM', 'GAME', 'EXPLORE'];
const ROOM_SUBTABS = ['HOT', 'JOINED', 'TALENT SHOW', 'CHAT', 'MEETING'];

function RoomCard({ room, colors, onPress, onDelete }: {
  room: Room;
  colors: any;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.roomCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      onLongPress={onDelete}
      activeOpacity={0.8}
    >
      <View style={[styles.roomCardAvatar, { backgroundColor: room.type === 'public' ? colors.secondary : '#c44aff' }]}>
        <Feather name={room.type === 'public' ? 'globe' : 'lock'} size={20} color="#fff" />
      </View>
      <View style={styles.roomCardInfo}>
        <View style={styles.roomCardTop}>
          <Text style={[styles.roomCardName, { color: colors.text }]} numberOfLines={1}>{room.name}</Text>
          <View style={[styles.roomTypePill, { backgroundColor: room.type === 'public' ? '#1e3a5f' : '#3a1060' }]}>
            <Text style={[styles.roomTypePillText, { color: room.type === 'public' ? '#60aaff' : '#c44aff' }]}>
              {room.type}
            </Text>
          </View>
        </View>
        {!!room.description && (
          <Text style={[styles.roomCardDesc, { color: colors.mutedForeground }]} numberOfLines={1}>
            {room.description}
          </Text>
        )}
        <View style={styles.roomCardMeta}>
          <Feather name="users" size={12} color={colors.mutedForeground} />
          <Text style={[styles.roomCardMetaText, { color: colors.mutedForeground }]}>{room.members}</Text>
          {room.topic && (
            <>
              <Text style={{ color: colors.border }}>·</Text>
              <Text style={[styles.roomCardMetaText, { color: colors.accent }]}>{room.topic}</Text>
            </>
          )}
          <Text style={{ color: colors.border }}>·</Text>
          <Text style={[styles.roomCardMetaText, { color: colors.mutedForeground }]}>
            {room.messages.length} msg{room.messages.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

export default function RoomScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { rooms, deleteRoom, loading } = useRooms();

  const [activeSection, setActiveSection] = useState('ROOM');
  const [activeSubTab, setActiveSubTab] = useState('CHAT');

  const topPadding = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPadding = Platform.OS === 'web' ? 34 : insets.bottom;

  function handleDeleteRoom(id: string, name: string) {
    Alert.alert('Delete Room', `Delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          deleteRoom(id);
        },
      },
    ]);
  }

  // Rooms filtered by sub-tab
  const filteredRooms = (() => {
    if (activeSubTab === 'JOINED') return rooms;
    if (activeSubTab === 'HOT') return [...rooms].sort((a, b) => b.members - a.members);
    if (activeSubTab === 'CHAT') return rooms.filter((r) => r.type === 'public');
    return rooms;
  })();

  const showCreateRoom = activeSubTab === 'CHAT' && rooms.length === 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Navigation */}
      <View style={[styles.topNav, { paddingTop: topPadding, backgroundColor: colors.background }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.topNavContent}
        >
          {SECTIONS.map((section) => (
            <TouchableOpacity
              key={section}
              onPress={() => setActiveSection(section)}
              style={styles.topNavItem}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.topNavText,
                  {
                    color: activeSection === section ? colors.topNavActive : colors.topNavInactive,
                    fontWeight: activeSection === section ? '800' : '500',
                  },
                ]}
              >
                {section}
              </Text>
              {activeSection === section && (
                <View style={[styles.topNavUnderline, { backgroundColor: colors.primary }]} />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.topNavIcons}>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <Feather name="bell" size={20} color={colors.topNavInactive} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} activeOpacity={0.7}>
            <Feather name="search" size={20} color={colors.topNavInactive} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Sub Tabs */}
      <View style={[styles.subTabBar, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.subTabContent}
        >
          {ROOM_SUBTABS.map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => setActiveSubTab(tab)}
              style={styles.subTabItem}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.subTabText,
                  {
                    color: activeSubTab === tab ? colors.topNavActive : colors.topNavInactive,
                    fontWeight: activeSubTab === tab ? '700' : '400',
                  },
                ]}
              >
                {tab}
              </Text>
              {activeSubTab === tab && (
                <View style={[styles.subTabUnderline, { backgroundColor: colors.primary }]} />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Premium Banner */}
      <View style={[styles.premiumBanner, { backgroundColor: '#5c0e9e' }]}>
        <Text style={styles.crownEmoji}>👑</Text>
        <Text style={styles.premiumText}>PREMIUM ACCESS</Text>
        <Text style={styles.gemEmoji}>💎</Text>
      </View>

      {/* Main Content */}
      <View style={styles.mainContent}>
        {showCreateRoom ? (
          /* Empty state - show create room UI */
          <View style={[styles.createRoomCard, { backgroundColor: '#1a0840' }]}>
            <Text style={styles.createTitle}>CREATE NEW ROOM</Text>
            <TouchableOpacity
              style={styles.plusButtonWrapper}
              activeOpacity={0.8}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push('/create-room');
              }}
            >
              <View style={[styles.plusButton, { backgroundColor: '#a035d8' }]}>
                <Text style={styles.plusIcon}>＋</Text>
              </View>
            </TouchableOpacity>
            <Text style={[styles.createSubText, { color: '#c8b4e8' }]}>
              Start a conversation by creating{'\n'}your own space.
            </Text>
            <Text style={[styles.createSubText, { color: '#c8b4e8', marginTop: 6 }]}>
              Join a quick match or private{'\n'}chat below.
            </Text>
          </View>
        ) : (
          /* Rooms list */
          <View style={{ flex: 1 }}>
            {activeSubTab === 'CHAT' && (
              <TouchableOpacity
                style={[styles.createRoomMiniBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push('/create-room');
                }}
                activeOpacity={0.8}
              >
                <View style={[styles.miniPlusIcon, { backgroundColor: colors.primary }]}>
                  <Feather name="plus" size={16} color="#fff" />
                </View>
                <Text style={[styles.createRoomMiniText, { color: colors.text }]}>Create New Room</Text>
                <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
              </TouchableOpacity>
            )}
            <FlatList
              data={filteredRooms}
              keyExtractor={(r) => r.id}
              renderItem={({ item }) => (
                <RoomCard
                  room={item}
                  colors={colors}
                  onPress={() => router.push({ pathname: '/room/[id]', params: { id: item.id } })}
                  onDelete={() => handleDeleteRoom(item.id, item.name)}
                />
              )}
              contentContainerStyle={styles.roomList}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Feather name="inbox" size={40} color={colors.mutedForeground} />
                  <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                    No rooms here yet
                  </Text>
                </View>
              }
            />
          </View>
        )}
      </View>

      {/* Bottom Action Buttons */}
      <View
        style={[
          styles.actionButtons,
          { paddingBottom: (Platform.OS === 'web' ? 34 : 0) + 14 },
        ]}
      >
        <TouchableOpacity
          style={styles.quickMatchBtn}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/quick-match');
          }}
        >
          <Text style={styles.actionBtnText}>QUICK MATCH</Text>
          <Text style={styles.actionBtnEmoji}>🧡</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.privateChatBtn, { backgroundColor: '#7b22e8' }]}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/private-chat');
          }}
        >
          <Text style={styles.actionBtnText}>PRIVATE CHAT</Text>
          <Text style={styles.actionBtnEmoji}>🙂</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 8,
  },
  topNavContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 4,
  },
  topNavItem: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  topNavText: { fontSize: 13, letterSpacing: 0.8 },
  topNavUnderline: { height: 2, width: '100%', borderRadius: 1, marginTop: 4 },
  topNavIcons: { flexDirection: 'row', paddingRight: 12, gap: 8 },
  iconBtn: { padding: 6 },
  subTabBar: { borderBottomWidth: 1 },
  subTabContent: { flexDirection: 'row', paddingHorizontal: 12, gap: 4 },
  subTabItem: { paddingHorizontal: 12, paddingVertical: 10, alignItems: 'center' },
  subTabText: { fontSize: 12, letterSpacing: 0.5 },
  subTabUnderline: { height: 2, width: '100%', borderRadius: 1, marginTop: 4 },
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  crownEmoji: { fontSize: 28 },
  premiumText: { color: '#ff88ff', fontWeight: '800', fontSize: 15, letterSpacing: 1.5, flex: 1 },
  gemEmoji: { fontSize: 20 },
  mainContent: { flex: 1, padding: 12 },
  createRoomCard: {
    flex: 1,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 20,
  },
  createTitle: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  plusButtonWrapper: {
    shadowColor: '#cc44ff',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 10,
  },
  plusButton: {
    width: 88,
    height: 88,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusIcon: { color: '#fff', fontSize: 48, lineHeight: 56, fontWeight: '300' },
  createSubText: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  createRoomMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  miniPlusIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  createRoomMiniText: { flex: 1, fontSize: 15, fontWeight: '600' },
  roomList: { gap: 10, paddingBottom: 8 },
  roomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  roomCardAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  roomCardInfo: { flex: 1, gap: 4 },
  roomCardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  roomCardName: { flex: 1, fontSize: 15, fontWeight: '700' },
  roomTypePill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  roomTypePillText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  roomCardDesc: { fontSize: 13 },
  roomCardMeta: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  roomCardMetaText: { fontSize: 12 },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 15 },
  actionButtons: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 8, gap: 12 },
  quickMatchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8177a',
    borderRadius: 32,
    paddingVertical: 16,
    gap: 6,
  },
  privateChatBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    paddingVertical: 16,
    gap: 6,
  },
  actionBtnText: { color: '#fff', fontWeight: '800', fontSize: 13, letterSpacing: 0.8 },
  actionBtnEmoji: { fontSize: 18 },
});
