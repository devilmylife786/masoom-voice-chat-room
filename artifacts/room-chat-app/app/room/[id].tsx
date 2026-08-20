import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Animated,
  Modal,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, router } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { useRooms, Message } from '@/context/RoomContext';
import { useAudioRoom } from '@/hooks/useAudioRoom';
import { GIFTS, type Gift, useMasoom } from '@/context/MasoomContext';
import * as Haptics from 'expo-haptics';

// ─── Types ────────────────────────────────────────────────────────────────────

type UserRole = 'owner' | 'admin' | 'speaker';

interface Occupant {
  name: string;
  isMuted: boolean;
  isMe: boolean;
  avatarColor: string;
  isSpeaking: boolean;
  role: UserRole;
}

interface Seat {
  id: number;       // 0 = owner seat
  isOwnerSeat: boolean;
  occupant: Occupant | null;
}

// ─── Initial seats (1 owner + 8 speakers = 9) ────────────────────────────────

function makeInitialSeats(): Seat[] {
  return [
    {
      id: 0, isOwnerSeat: true,
      occupant: { name: 'Owner', isMuted: false, isMe: false, avatarColor: '#ff2d87', isSpeaking: true, role: 'owner' },
    },
    {
      id: 1, isOwnerSeat: false,
      occupant: { name: 'Alex', isMuted: false, isMe: false, avatarColor: '#9b22e8', isSpeaking: false, role: 'admin' },
    },
    { id: 2, isOwnerSeat: false, occupant: null },
    {
      id: 3, isOwnerSeat: false,
      occupant: { name: 'Sam', isMuted: true, isMe: false, avatarColor: '#3a86ff', isSpeaking: false, role: 'speaker' },
    },
    { id: 4, isOwnerSeat: false, occupant: null },
    {
      id: 5, isOwnerSeat: false,
      occupant: { name: 'Riley', isMuted: false, isMe: false, avatarColor: '#c44aff', isSpeaking: false, role: 'speaker' },
    },
    { id: 6, isOwnerSeat: false, occupant: null },
    {
      id: 7, isOwnerSeat: false,
      occupant: { name: 'Morgan', isMuted: false, isMe: false, avatarColor: '#00c896', isSpeaking: false, role: 'speaker' },
    },
    { id: 8, isOwnerSeat: false, occupant: null },
  ];
}

// ─── Speaking ring ────────────────────────────────────────────────────────────

function SpeakingRing({ active, size }: { active: boolean; size: number }) {
  const scale   = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (active) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(scale,   { toValue: 1.35, duration: 650, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.75, duration: 325, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(scale,   { toValue: 1,    duration: 650, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0,    duration: 325, useNativeDriver: true }),
          ]),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      scale.setValue(1);
      opacity.setValue(0);
    }
  }, [active]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size, height: size, borderRadius: size / 2,
        borderWidth: 2.5, borderColor: '#ff2d87',
        transform: [{ scale }], opacity,
      }}
    />
  );
}

// ─── Role badge helpers ───────────────────────────────────────────────────────

function roleBadgeProps(role: UserRole): { label: string; bg: string } | null {
  if (role === 'owner') return null;               // crown already shows
  if (role === 'admin') return { label: '★', bg: '#f59e0b' };
  return null;
}

// ─── Single seat button ───────────────────────────────────────────────────────

function SeatButton({
  seat, onPress, size,
}: { seat: Seat; onPress: (id: number) => void; size: number }) {
  const occ = seat.occupant;
  const badge = occ ? roleBadgeProps(occ.role) : null;

  return (
    <TouchableOpacity onPress={() => onPress(seat.id)} activeOpacity={0.75} style={styles.seatWrapper}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {occ && !occ.isMuted && <SpeakingRing active={occ.isSpeaking} size={size} />}

        {occ ? (
          <View style={[
            styles.seatAvatar,
            { width: size, height: size, borderRadius: size / 2, backgroundColor: occ.avatarColor,
              borderWidth: occ.isMe ? 2.5 : 0, borderColor: '#fff' },
          ]}>
            <Text style={[styles.seatAvatarText, { fontSize: size * 0.38 }]}>
              {occ.name[0].toUpperCase()}
            </Text>

            {/* Crown badge — owner seat */}
            {seat.isOwnerSeat && (
              <View style={styles.crownBadge}><Text style={{ fontSize: 11 }}>👑</Text></View>
            )}

            {/* Star badge — admin */}
            {badge && (
              <View style={[styles.roleBadge, { backgroundColor: badge.bg }]}>
                <Text style={styles.roleBadgeText}>{badge.label}</Text>
              </View>
            )}

            {/* Mic badge */}
            <View style={[styles.micBadge, { backgroundColor: occ.isMuted ? '#444' : '#ff2d87' }]}>
              <Feather name={occ.isMuted ? 'mic-off' : 'mic'} size={9} color="#fff" />
            </View>
          </View>
        ) : (
          <View style={[
            styles.seatEmpty,
            { width: size, height: size, borderRadius: size / 2,
              borderColor: seat.isOwnerSeat ? '#ff2d87' : '#3d1060' },
          ]}>
            <Feather name="plus" size={size * 0.3} color={seat.isOwnerSeat ? '#ff2d87' : '#5a3080'} />
          </View>
        )}
      </View>

      <Text numberOfLines={1} style={[styles.seatName, { maxWidth: size + 14 }]}>
        {occ ? (occ.isMe ? 'Me' : occ.name) : (seat.isOwnerSeat ? 'Owner' : 'Open')}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Owner management modal ───────────────────────────────────────────────────

interface ManageModalProps {
  seat: Seat | null;
  visible: boolean;
  onClose: () => void;
  onMuteToggle: (seatId: number) => void;
  onSetRole: (seatId: number, role: UserRole) => void;
  onKick: (seatId: number) => void;
  colors: any;
  insets: { bottom: number };
}

function ManageModal({
  seat, visible, onClose, onMuteToggle, onSetRole, onKick, colors, insets,
}: ManageModalProps) {
  if (!seat?.occupant) return null;
  const occ = seat.occupant;

  const isOwner = occ.role === 'owner';
  const isAdmin = occ.role === 'admin';

  type Action = { icon: string; label: string; sub: string; color: string; onPress: () => void };

  const actions: Action[] = [
    {
      icon: occ.isMuted ? 'mic' : 'mic-off',
      label: occ.isMuted ? 'Unmute Mic' : 'Mute Mic',
      sub: occ.isMuted ? "Allow this user to speak" : "Silence this user's microphone",
      color: occ.isMuted ? '#00c896' : '#ff2d87',
      onPress: () => { onMuteToggle(seat.id); onClose(); },
    },
    ...(isAdmin
      ? [{
          icon: 'shield-off' as const,
          label: 'Remove Admin',
          sub: 'Revoke admin privileges',
          color: '#f59e0b',
          onPress: () => { onSetRole(seat.id, 'speaker'); onClose(); },
        }]
      : !isOwner
        ? [{
            icon: 'shield' as const,
            label: 'Make Admin',
            sub: 'Grant ability to manage speakers',
            color: '#f59e0b',
            onPress: () => { onSetRole(seat.id, 'admin'); onClose(); },
          }]
        : []
    ),
    ...(!isOwner
      ? [{
          icon: 'award' as const,
          label: 'Transfer Ownership',
          sub: 'Make this user the new Owner',
          color: '#ff2d87',
          onPress: () => { onSetRole(seat.id, 'owner'); onClose(); },
        }]
      : []
    ),
    {
      icon: 'user-x',
      label: 'Remove from Seat',
      sub: 'Move this user back to audience',
      color: '#ef4444',
      onPress: () => { onKick(seat.id); onClose(); },
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose} />

      <View style={[styles.modalSheet, { backgroundColor: colors.card, paddingBottom: insets.bottom + 16 }]}>
        {/* Handle */}
        <View style={[styles.modalHandle, { backgroundColor: colors.border }]} />

        {/* User header */}
        <View style={styles.modalHeader}>
          <View style={[styles.modalAvatar, { backgroundColor: occ.avatarColor }]}>
            <Text style={styles.modalAvatarText}>{occ.name[0].toUpperCase()}</Text>
            {seat.isOwnerSeat && <View style={styles.modalCrown}><Text style={{ fontSize: 10 }}>👑</Text></View>}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.modalName, { color: colors.text }]}>{occ.name}</Text>
            <View style={styles.modalRoleRow}>
              <View style={[styles.modalRolePill, {
                backgroundColor:
                  occ.role === 'owner' ? '#ff2d8722' :
                  occ.role === 'admin' ? '#f59e0b22' : '#9b22e822',
              }]}>
                <Text style={[styles.modalRoleText, {
                  color:
                    occ.role === 'owner' ? '#ff2d87' :
                    occ.role === 'admin' ? '#f59e0b' : '#c44aff',
                }]}>
                  {occ.role === 'owner' ? '👑 Owner' : occ.role === 'admin' ? '★ Admin' : '🎤 Speaker'}
                </Text>
              </View>
              {occ.isMuted && (
                <View style={[styles.modalRolePill, { backgroundColor: '#44444422' }]}>
                  <Text style={[styles.modalRoleText, { color: '#888' }]}>Muted</Text>
                </View>
              )}
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.modalClose}>
            <Feather name="x" size={18} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        <View style={[styles.modalDivider, { backgroundColor: colors.border }]} />

        {/* Action list */}
        <Text style={[styles.modalSectionLabel, { color: colors.mutedForeground }]}>OWNER CONTROLS</Text>

        {actions.map((a) => (
          <TouchableOpacity
            key={a.label}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); a.onPress(); }}
            activeOpacity={0.75}
            style={styles.modalAction}
          >
            <View style={[styles.modalActionIcon, { backgroundColor: a.color + '22' }]}>
              <Feather name={a.icon as any} size={18} color={a.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.modalActionLabel, { color: colors.text }]}>{a.label}</Text>
              <Text style={[styles.modalActionSub, { color: colors.mutedForeground }]}>{a.sub}</Text>
            </View>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        ))}
      </View>
    </Modal>
  );
}

// ─── Stage section ────────────────────────────────────────────────────────────

function StageSection({
  seats, onSeatPress, mySeatId, myRole, isMuted,
  onToggleMic, onLeave, audioState, colors, onGift,
}: {
  seats: Seat[];
  onSeatPress: (id: number) => void;
  mySeatId: number | null;
  myRole: UserRole | null;
  isMuted: boolean;
  onToggleMic: () => void;
  onLeave: () => void;
  audioState: string;
  colors: any;
  onGift: () => void;
}) {
  const ownerSeat    = seats[0];
  const speakerSeats = seats.slice(1);
  const row1 = speakerSeats.slice(0, 4);
  const row2 = speakerSeats.slice(4, 8);

  const dotColor =
    audioState === 'live'       ? '#00c896' :
    audioState === 'connecting' ? '#f59e0b' :
    audioState === 'error'      ? '#ef4444' : '#555';

  return (
    <View style={[styles.stage, { backgroundColor: colors.background }]}>
      {/* Live audio indicator */}
      <View style={styles.liveRow}>
        <View style={[styles.liveDot, { backgroundColor: dotColor }]} />
        <Text style={[styles.liveLabel, { color: colors.mutedForeground }]}>
          {audioState === 'live'       ? 'LIVE AUDIO'  :
           audioState === 'connecting' ? 'CONNECTING…' :
           audioState === 'error'      ? 'AUDIO ERROR' : 'AUDIO OFF'}
        </Text>
        {(myRole === 'owner' || myRole === 'admin') && (
          <View style={styles.managerBadge}>
            <Text style={styles.managerBadgeText}>
              {myRole === 'owner' ? '👑 Owner' : '★ Admin'}
            </Text>
          </View>
        )}
      </View>

      {/* Owner row */}
      <View style={styles.stageRowCenter}>
        <SeatButton seat={ownerSeat} onPress={onSeatPress} size={70} />
      </View>

      {/* Speaker rows — 4 + 4 */}
      <View style={styles.stageRow}>
        {row1.map((s) => <SeatButton key={s.id} seat={s} onPress={onSeatPress} size={52} />)}
      </View>
      <View style={styles.stageRow}>
        {row2.map((s) => <SeatButton key={s.id} seat={s} onPress={onSeatPress} size={52} />)}
      </View>

      {/* Action bar */}
      <View style={styles.stageActions}>
        {mySeatId !== null ? (
          <>
            <TouchableOpacity
              onPress={onToggleMic}
              activeOpacity={0.8}
              style={[styles.actionBtn, { backgroundColor: isMuted ? '#333' : '#ff2d87' }]}
            >
              <Feather name={isMuted ? 'mic-off' : 'mic'} size={15} color="#fff" />
              <Text style={styles.actionBtnLabel}>{isMuted ? 'Unmute' : 'Mute'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onLeave}
              activeOpacity={0.8}
              style={[styles.actionBtn, { backgroundColor: '#2a0d50' }]}
            >
              <Feather name="log-out" size={15} color="#b399d4" />
              <Text style={[styles.actionBtnLabel, { color: '#b399d4' }]}>Leave</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            onPress={() => {
              const empty = seats.slice(1).find((s) => !s.occupant);
              if (empty) onSeatPress(empty.id);
            }}
            activeOpacity={0.8}
            style={[styles.actionBtn, { backgroundColor: '#9b22e8' }]}
          >
            <Feather name="mic" size={15} color="#fff" />
            <Text style={styles.actionBtnLabel}>Request Mic</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity onPress={onGift} activeOpacity={0.8} style={[styles.actionBtn, { backgroundColor: '#2a0d50' }]}>
          <Text style={{ fontSize: 15 }}>🎁</Text>
          <Text style={[styles.actionBtnLabel, { color: '#b399d4' }]}>Gift</Text>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.8} style={[styles.actionBtn, { backgroundColor: '#2a0d50' }]}>
          <Text style={{ fontSize: 15 }}>❤️</Text>
          <Text style={[styles.actionBtnLabel, { color: '#b399d4' }]}>Like</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.stageDivider, { backgroundColor: colors.border }]} />
      <Text style={[styles.chatLabel, { color: colors.mutedForeground }]}>Live Chat</Text>
    </View>
  );
}

// ─── Message bubble ───────────────────────────────────────────────────────────

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function MessageBubble({ msg, colors }: { msg: Message; colors: any }) {
  const isMe = msg.sender === 'me';
  return (
    <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
      {!isMe && (
        <View style={[styles.msgAvatar, { backgroundColor: '#7b22e8' }]}>
          <Text style={styles.msgAvatarText}>{msg.senderName[0].toUpperCase()}</Text>
        </View>
      )}
      <View style={styles.msgContent}>
        {!isMe && <Text style={[styles.senderName, { color: '#c44aff' }]}>{msg.senderName}</Text>}
        <View style={[
          styles.bubble,
          { backgroundColor: isMe ? colors.primary : colors.card,
            borderBottomRightRadius: isMe ? 4 : 18, borderBottomLeftRadius: isMe ? 18 : 4 },
        ]}>
          <Text style={[styles.bubbleText, { color: '#fff' }]}>{msg.text}</Text>
        </View>
        <Text style={[styles.timeText, { color: colors.mutedForeground, textAlign: isMe ? 'right' : 'left' }]}>
          {formatTime(msg.timestamp)}
        </Text>
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function RoomChatScreen() {
  const { id }   = useLocalSearchParams<{ id: string }>();
  const colors   = useColors();
  const insets   = useSafeAreaInsets();
  const { getRoom, sendRoomMessage } = useRooms();
  const { diamonds, sendGift } = useMasoom();

  const [text,    setText]    = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList>(null);

  // Stage state
  const [seats,    setSeats]    = useState<Seat[]>(makeInitialSeats);
  const [mySeatId, setMySeatId] = useState<number | null>(null);
  const [isMuted,  setIsMuted]  = useState(false);

  // Management modal
  const [manageSeat, setManageSeat] = useState<Seat | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftNotice, setGiftNotice] = useState('');

  const room     = getRoom(id ?? '');
  const messages = room?.messages ?? [];

  const topPadding    = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPadding = Platform.OS === 'web' ? 34 : insets.bottom;

  // Derive my current role from which seat I'm in
  const myRole: UserRole | null = mySeatId !== null
    ? (seats.find((s) => s.id === mySeatId)?.occupant?.role ?? 'speaker')
    : null;

  const canManage = myRole === 'owner' || myRole === 'admin';

  // ── Audio ────────────────────────────────────────────────────────────────
  const { audioState } = useAudioRoom({ roomId: id ?? '', seatId: mySeatId, isMuted });

  // ── Bot speaking simulation ───────────────────────────────────────────────
  useEffect(() => {
    const iv = setInterval(() => {
      setSeats((prev) =>
        prev.map((s) => {
          if (!s.occupant || s.occupant.isMe || s.occupant.isMuted) return s;
          if (Math.random() < 0.22) {
            return { ...s, occupant: { ...s.occupant, isSpeaking: !s.occupant.isSpeaking } };
          }
          return s;
        })
      );
    }, 1800);
    return () => clearInterval(iv);
  }, []);

  // ── Seat press ────────────────────────────────────────────────────────────
  const handleSeatPress = useCallback((seatId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    setSeats((prev) => {
      const seat = prev.find((s) => s.id === seatId);
      if (!seat) return prev;

      // Tapping my own seat → no-op
      if (seat.occupant?.isMe) return prev;

      // Tapping another occupied seat —
      //   owner/admin → open management modal
      //   regular user → ignore
      if (seat.occupant && !seat.occupant.isMe) {
        if (canManage) setManageSeat(seat);
        return prev;
      }

      // Tapping an empty seat → sit down
      const freed = mySeatId !== null
        ? prev.map((s) => (s.id === mySeatId ? { ...s, occupant: null } : s))
        : prev;

      // Inherit role: owner seat → owner, else speaker
      const newRole: UserRole = seat.isOwnerSeat ? 'owner' : 'speaker';

      setMySeatId(seatId);
      setIsMuted(false);

      return freed.map((s) =>
        s.id === seatId
          ? { ...s, occupant: { name: 'You', isMuted: false, isMe: true, avatarColor: '#ff2d87', isSpeaking: true, role: newRole } }
          : s
      );
    });
  }, [mySeatId, canManage]);

  // ── Mute toggle (self) ────────────────────────────────────────────────────
  const handleToggleMic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (mySeatId === null) return;
    setIsMuted((prev) => {
      const next = !prev;
      setSeats((s) =>
        s.map((seat) =>
          seat.id === mySeatId && seat.occupant?.isMe
            ? { ...seat, occupant: { ...seat.occupant!, isMuted: next, isSpeaking: !next } }
            : seat
        )
      );
      return next;
    });
  }, [mySeatId]);

  // ── Leave seat ─────────────────────────────────────────────────────────────
  const handleLeaveSeat = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (mySeatId === null) return;
    setSeats((prev) => prev.map((s) => (s.id === mySeatId ? { ...s, occupant: null } : s)));
    setMySeatId(null);
    setIsMuted(false);
  }, [mySeatId]);

  // ── Owner: mute/unmute another user ───────────────────────────────────────
  const handleMuteToggle = useCallback((seatId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSeats((prev) =>
      prev.map((s) => {
        if (s.id !== seatId || !s.occupant) return s;
        const next = !s.occupant.isMuted;
        return { ...s, occupant: { ...s.occupant, isMuted: next, isSpeaking: next ? false : s.occupant.isSpeaking } };
      })
    );
    // Refresh modal seat with updated state
    setManageSeat((prev) => {
      if (!prev || prev.id !== seatId || !prev.occupant) return prev;
      const next = !prev.occupant.isMuted;
      return { ...prev, occupant: { ...prev.occupant, isMuted: next, isSpeaking: next ? false : prev.occupant.isSpeaking } };
    });
  }, []);

  // ── Owner: set role (admin / owner / speaker) ─────────────────────────────
  const handleSetRole = useCallback((seatId: number, role: UserRole) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSeats((prev) => {
      let next = prev.map((s) => {
        if (s.id !== seatId || !s.occupant) return s;
        return { ...s, occupant: { ...s.occupant, role } };
      });

      // If transferring ownership: demote the current owner to admin
      if (role === 'owner') {
        next = next.map((s) => {
          if (!s.occupant || s.id === seatId) return s;
          if (s.occupant.role === 'owner') {
            return { ...s, occupant: { ...s.occupant, role: 'admin' as UserRole } };
          }
          return s;
        });
        // Also update my own seat if I was the owner
        if (mySeatId !== null) {
          const myOldSeat = next.find((s) => s.id === mySeatId);
          if (myOldSeat?.occupant?.isMe && myOldSeat.occupant.role !== 'owner') {
            // My role was just demoted — reflect in state
            // (already handled above since we mapped all seats)
          }
        }
      }
      return next;
    });
  }, [mySeatId]);

  // ── Owner: kick user from seat ────────────────────────────────────────────
  const handleKick = useCallback((seatId: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setSeats((prev) => prev.map((s) => (s.id === seatId ? { ...s, occupant: null } : s)));
  }, []);

  async function handleGift(gift: Gift) {
    const recipient = seats.find((s) => s.occupant && !s.occupant.isMe)?.occupant?.name ?? 'Room Owner';
    const sent = await sendGift(gift, recipient);
    setGiftNotice(sent ? `${gift.emoji} ${gift.name} sent to ${recipient}!` : 'Not enough diamonds. Top up your wallet first.');
    if (sent) setTimeout(() => setGiftOpen(false), 900);
  }

  // ── Chat send ─────────────────────────────────────────────────────────────
  async function handleSend() {
    if (!text.trim() || sending || !id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSending(true);
    const msg = text.trim();
    setText('');
    await sendRoomMessage(id, msg);
    setSending(false);
  }

  if (!room) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.mutedForeground, textAlign: 'center', marginTop: 100 }}>
          Room not found
        </Text>
      </View>
    );
  }

  const invertedMessages = [...messages].reverse();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPadding, backgroundColor: colors.card }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={[styles.roomName, { color: colors.text }]} numberOfLines={1}>{room.name}</Text>
          <Text style={[styles.memberCount, { color: colors.mutedForeground }]}>
            {room.members} member{room.members !== 1 ? 's' : ''} · {room.type}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Feather name="share-2" size={19} color={colors.mutedForeground} style={{ marginRight: 14 }} />
          <Feather name="users"   size={20} color={colors.mutedForeground} />
        </View>
      </View>

      {/* Stage + inverted chat list */}
      <FlatList
        ref={listRef}
        data={invertedMessages}
        keyExtractor={(m) => m.id}
        inverted
        renderItem={({ item }) => <MessageBubble msg={item} colors={colors} />}
        contentContainerStyle={[styles.msgList, { paddingBottom: 8 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListFooterComponent={
          <StageSection
            seats={seats}
            onSeatPress={handleSeatPress}
            mySeatId={mySeatId}
            myRole={myRole}
            isMuted={isMuted}
            onToggleMic={handleToggleMic}
            onLeave={handleLeaveSeat}
            audioState={audioState}
            colors={colors}
            onGift={() => { setGiftNotice(''); setGiftOpen(true); }}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No messages yet. Say hello! 👋
            </Text>
          </View>
        }
      />

      {/* Input bar */}
      <View style={[
        styles.inputBar,
        { backgroundColor: colors.card, paddingBottom: bottomPadding + 10, borderTopColor: colors.border },
      ]}>
        <TextInput
          style={[styles.textInput, { backgroundColor: colors.surface, color: colors.text }]}
          placeholder="Say something..."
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
          disabled={!text.trim() || sending}
        >
          <Feather name="send" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Owner management modal */}
      <ManageModal
        seat={manageSeat}
        visible={!!manageSeat}
        onClose={() => setManageSeat(null)}
        onMuteToggle={handleMuteToggle}
        onSetRole={handleSetRole}
        onKick={handleKick}
        colors={colors}
        insets={{ bottom: insets.bottom }}
      />
      <Modal visible={giftOpen} transparent animationType="slide" onRequestClose={() => setGiftOpen(false)}>
        <TouchableOpacity style={styles.giftOverlay} activeOpacity={1} onPress={() => setGiftOpen(false)} />
        <View style={[styles.giftSheet, { backgroundColor: colors.card, paddingBottom: bottomPadding + 18 }]}>
          <View style={styles.giftHeader}><Text style={[styles.giftTitle, { color: colors.text }]}>Send a gift</Text><Text style={{ color: colors.mutedForeground }}>💎 {diamonds.toLocaleString()}</Text></View>
          <View style={styles.giftGrid}>{GIFTS.map((gift) => <TouchableOpacity key={gift.id} style={[styles.giftCard, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => handleGift(gift)}><Text style={styles.giftEmoji}>{gift.emoji}</Text><Text style={[styles.giftName, { color: colors.text }]}>{gift.name}</Text><Text style={{ color: colors.primary, fontSize: 11, fontWeight: '800' }}>{gift.cost} 💎</Text></TouchableOpacity>)}</View>
          {!!giftNotice && <Text style={[styles.giftNotice, { color: giftNotice.startsWith('Not') ? '#ef4444' : '#00c896' }]}>{giftNotice}</Text>}
        </View>
      </Modal>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingBottom: 14, gap: 12,
  },
  backBtn:       { padding: 6 },
  headerInfo:    { flex: 1 },
  roomName:      { fontSize: 16, fontWeight: '700' },
  memberCount:   { fontSize: 12, marginTop: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', padding: 4 },

  // Stage
  stage: { paddingTop: 16, paddingHorizontal: 10, paddingBottom: 4 },

  liveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 14 },
  liveDot:  { width: 7, height: 7, borderRadius: 4 },
  liveLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1 },

  managerBadge: {
    marginLeft: 6,
    backgroundColor: '#ff2d8722',
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 10,
  },
  managerBadgeText: { fontSize: 10, color: '#ff2d87', fontWeight: '700' },

  stageRowCenter: { alignItems: 'center', marginBottom: 16 },
  stageRow: { flexDirection: 'row', justifyContent: 'space-evenly', marginBottom: 16 },

  seatWrapper:    { alignItems: 'center', gap: 5 },
  seatAvatar:     { alignItems: 'center', justifyContent: 'center' },
  seatAvatarText: { color: '#fff', fontWeight: '800' },

  crownBadge: { position: 'absolute', top: -13, alignSelf: 'center' },
  roleBadge: {
    position: 'absolute', top: -6, right: -4,
    width: 16, height: 16, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#150428',
  },
  roleBadgeText: { fontSize: 8, color: '#fff', fontWeight: '900' },

  micBadge: {
    position: 'absolute', bottom: -3, right: -3,
    width: 18, height: 18, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: '#150428',
  },
  seatEmpty: { borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  seatName:  { fontSize: 10, color: '#b399d4', fontWeight: '500', textAlign: 'center' },

  stageActions: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 8, marginTop: 2, marginBottom: 16, flexWrap: 'wrap',
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20,
  },
  actionBtnLabel: { color: '#fff', fontSize: 12, fontWeight: '600' },

  stageDivider: { height: 1, marginBottom: 6 },
  chatLabel:    { fontSize: 11, fontWeight: '600', letterSpacing: 0.5, textAlign: 'center', marginBottom: 6 },

  // Chat
  msgList:  { padding: 12, gap: 12 },
  msgRow:   { flexDirection: 'row', gap: 8, maxWidth: '80%' },
  msgRowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  msgAvatar: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  msgAvatarText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  msgContent:    { flex: 1, gap: 2 },
  senderName:    { fontSize: 11, fontWeight: '600', marginLeft: 4 },
  bubble:        { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleText:    { fontSize: 15, lineHeight: 21 },
  timeText:      { fontSize: 10, marginHorizontal: 4 },
  emptyState:    { alignItems: 'center', justifyContent: 'center', paddingVertical: 30 },
  emptyText:     { fontSize: 15, textAlign: 'center' },

  // Input
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 12, paddingTop: 12, gap: 10, borderTopWidth: 1,
  },
  textInput: {
    flex: 1, borderRadius: 22, paddingHorizontal: 16,
    paddingVertical: 10, fontSize: 15, maxHeight: 100,
  },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },

  giftOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  giftSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 },
  giftHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  giftTitle: { fontSize: 19, fontWeight: '900' },
  giftGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  giftCard: { width: '18.5%', minWidth: 58, borderWidth: 1, borderRadius: 14, alignItems: 'center', paddingVertical: 10, gap: 4 },
  giftEmoji: { fontSize: 27 },
  giftName: { fontSize: 10, fontWeight: '800' },
  giftNotice: { textAlign: 'center', fontWeight: '800', marginTop: 13 },

  // Management modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.55)',
  },
  modalSheet: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingTop: 12, paddingHorizontal: 20,
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 2,
    alignSelf: 'center', marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16,
  },
  modalAvatar: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
  },
  modalAvatarText: { color: '#fff', fontWeight: '800', fontSize: 20 },
  modalCrown: { position: 'absolute', top: -10, alignSelf: 'center' },
  modalName:  { fontSize: 17, fontWeight: '700' },
  modalRoleRow: { flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  modalRolePill: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  modalRoleText: { fontSize: 11, fontWeight: '700' },
  modalClose: { padding: 6 },
  modalDivider: { height: 1, marginBottom: 12 },
  modalSectionLabel: {
    fontSize: 10, fontWeight: '700', letterSpacing: 1, marginBottom: 8,
  },
  modalAction: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 12,
  },
  modalActionIcon: {
    width: 42, height: 42, borderRadius: 21,
    alignItems: 'center', justifyContent: 'center',
  },
  modalActionLabel: { fontSize: 15, fontWeight: '600' },
  modalActionSub:   { fontSize: 12, marginTop: 1 },
});
