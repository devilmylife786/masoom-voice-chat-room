import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Profile { name: string; bio: string; avatarUri?: string; id: string; }
export interface Gift { id: string; name: string; emoji: string; cost: number; beans: number; }
export interface GiftLog { id: string; gift: Gift; recipient: string; timestamp: number; }
export interface Family { name: string; badge: string; description: string; members: number; }
export interface AgoraSettings { appId: string; token: string; }

interface MasoomValue {
  profile: Profile;
  diamonds: number;
  beans: number;
  giftLogs: GiftLog[];
  family: Family | null;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  topUp: (amount: number) => Promise<void>;
  sendGift: (gift: Gift, recipient: string) => Promise<boolean>;
  createFamily: (family: Family) => Promise<void>;
  agoraSettings: AgoraSettings;
  updateAgoraSettings: (updates: Partial<AgoraSettings>) => Promise<void>;
}

export const GIFTS: Gift[] = [
  { id: 'rose', name: 'Rose', emoji: '🌹', cost: 10, beans: 6 },
  { id: 'heart', name: 'Heart', emoji: '💖', cost: 50, beans: 30 },
  { id: 'crown', name: 'Crown', emoji: '👑', cost: 500, beans: 300 },
  { id: 'rocket', name: 'Rocket', emoji: '🚀', cost: 1000, beans: 600 },
  { id: 'castle', name: 'Castle', emoji: '🏰', cost: 5000, beans: 3000 },
];

const KEY = '@masoom_state';
const MasoomContext = createContext<MasoomValue | null>(null);

export function MasoomProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile>({ name: 'Masoom', bio: 'Finding my people ✨', id: '88042197' });
  const [diamonds, setDiamonds] = useState(12480);
  const [beans, setBeans] = useState(3200);
  const [giftLogs, setGiftLogs] = useState<GiftLog[]>([]);
  const [family, setFamily] = useState<Family | null>(null);
  const [agoraSettings, setAgoraSettings] = useState<AgoraSettings>({ appId: '', token: '' });

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      if (!raw) return;
      try {
        const saved = JSON.parse(raw);
        if (saved.profile) setProfile(saved.profile);
        if (typeof saved.diamonds === 'number') setDiamonds(saved.diamonds);
        if (typeof saved.beans === 'number') setBeans(saved.beans);
        if (saved.giftLogs) setGiftLogs(saved.giftLogs);
        if (saved.family) setFamily(saved.family);
        if (saved.agoraSettings) setAgoraSettings({ appId: saved.agoraSettings.appId ?? '', token: saved.agoraSettings.token ?? '' });
      } catch {}
    });
  }, []);

  const persist = useCallback(async (next: Partial<{ profile: Profile; diamonds: number; beans: number; giftLogs: GiftLog[]; family: Family | null; agoraSettings: AgoraSettings }>) => {
    const current = { profile, diamonds, beans, giftLogs, family, agoraSettings };
    await AsyncStorage.setItem(KEY, JSON.stringify({ ...current, ...next }));
  }, [profile, diamonds, beans, giftLogs, family]);

  const updateProfile = useCallback(async (updates: Partial<Profile>) => {
    const next = { ...profile, ...updates };
    setProfile(next);
    await persist({ profile: next });
  }, [profile, persist]);

  const topUp = useCallback(async (amount: number) => {
    const next = diamonds + amount;
    setDiamonds(next);
    await persist({ diamonds: next });
  }, [diamonds, persist]);

  const sendGift = useCallback(async (gift: Gift, recipient: string) => {
    if (diamonds < gift.cost) return false;
    const nextDiamonds = diamonds - gift.cost;
    const nextBeans = beans + gift.beans;
    const log: GiftLog = { id: `${Date.now()}`, gift, recipient, timestamp: Date.now() };
    const nextLogs = [log, ...giftLogs];
    setDiamonds(nextDiamonds); setBeans(nextBeans); setGiftLogs(nextLogs);
    await persist({ diamonds: nextDiamonds, beans: nextBeans, giftLogs: nextLogs });
    return true;
  }, [diamonds, beans, giftLogs, persist]);

  const createFamily = useCallback(async (next: Family) => {
    setFamily(next);
    await persist({ family: next });
  }, [persist]);

  const updateAgoraSettings = useCallback(async (updates: Partial<AgoraSettings>) => {
    const next = { ...agoraSettings, ...updates };
    setAgoraSettings(next);
    await persist({ agoraSettings: next });
  }, [agoraSettings, persist]);

  return <MasoomContext.Provider value={{ profile, diamonds, beans, giftLogs, family, updateProfile, topUp, sendGift, createFamily, agoraSettings, updateAgoraSettings }}>{children}</MasoomContext.Provider>;
}

export function useMasoom() {
  const value = useContext(MasoomContext);
  if (!value) throw new Error('useMasoom must be used inside MasoomProvider');
  return value;
}