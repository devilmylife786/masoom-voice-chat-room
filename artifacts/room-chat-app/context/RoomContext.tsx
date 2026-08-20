import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Message {
  id: string;
  text: string;
  sender: 'me' | 'other';
  senderName: string;
  timestamp: number;
}

export interface Room {
  id: string;
  name: string;
  type: 'public' | 'private';
  description: string;
  members: number;
  createdAt: number;
  messages: Message[];
  topic?: string;
}

export interface PrivateChat {
  id: string;
  partnerName: string;
  messages: Message[];
  createdAt: number;
}

interface RoomContextValue {
  rooms: Room[];
  privateChats: PrivateChat[];
  loading: boolean;
  createRoom: (name: string, type: 'public' | 'private', description: string, topic?: string) => Promise<Room>;
  deleteRoom: (id: string) => Promise<void>;
  sendRoomMessage: (roomId: string, text: string) => Promise<void>;
  joinRoom: (roomId: string) => Promise<void>;
  createPrivateChat: (partnerName: string) => Promise<PrivateChat>;
  sendPrivateMessage: (chatId: string, text: string) => Promise<void>;
  getRoom: (id: string) => Room | undefined;
  getPrivateChat: (id: string) => PrivateChat | undefined;
}

const ROOMS_KEY = '@room_chat_rooms';
const PRIVATE_CHATS_KEY = '@room_chat_private';

const BOT_NAMES = ['Alex', 'Jordan', 'Sam', 'Riley', 'Morgan', 'Casey'];
const BOT_MESSAGES = [
  'Hey! Welcome to the room 👋',
  'Anyone here? Let\'s chat!',
  'This is a great room!',
  'Hello everyone!',
  'Just joined, what\'s up?',
  'Nice to meet you all!',
  'Great to be here 🎉',
  'Let\'s have a fun conversation!',
];

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function randomBot() {
  return BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
}
function randomBotMsg() {
  return BOT_MESSAGES[Math.floor(Math.random() * BOT_MESSAGES.length)];
}

const RoomContext = createContext<RoomContextValue | null>(null);

export function RoomProvider({ children }: { children: React.ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [privateChats, setPrivateChats] = useState<PrivateChat[]>([]);
  const [loading, setLoading] = useState(true);

  // Load from storage on mount
  useEffect(() => {
    async function load() {
      try {
        const [roomsRaw, chatsRaw] = await Promise.all([
          AsyncStorage.getItem(ROOMS_KEY),
          AsyncStorage.getItem(PRIVATE_CHATS_KEY),
        ]);
        if (roomsRaw) setRooms(JSON.parse(roomsRaw));
        if (chatsRaw) setPrivateChats(JSON.parse(chatsRaw));
      } catch (_) {}
      setLoading(false);
    }
    load();
  }, []);

  const saveRooms = useCallback(async (updated: Room[]) => {
    setRooms(updated);
    await AsyncStorage.setItem(ROOMS_KEY, JSON.stringify(updated));
  }, []);

  const saveChats = useCallback(async (updated: PrivateChat[]) => {
    setPrivateChats(updated);
    await AsyncStorage.setItem(PRIVATE_CHATS_KEY, JSON.stringify(updated));
  }, []);

  const createRoom = useCallback(async (
    name: string,
    type: 'public' | 'private',
    description: string,
    topic?: string,
  ): Promise<Room> => {
    const newRoom: Room = {
      id: genId(),
      name,
      type,
      description,
      topic,
      members: 1,
      createdAt: Date.now(),
      messages: [
        {
          id: genId(),
          text: `Room "${name}" created! Welcome everyone!`,
          sender: 'other',
          senderName: randomBot(),
          timestamp: Date.now(),
        },
      ],
    };
    await saveRooms([newRoom, ...rooms]);
    return newRoom;
  }, [rooms, saveRooms]);

  const deleteRoom = useCallback(async (id: string) => {
    await saveRooms(rooms.filter((r) => r.id !== id));
  }, [rooms, saveRooms]);

  const joinRoom = useCallback(async (roomId: string) => {
    const updated = rooms.map((r) =>
      r.id === roomId ? { ...r, members: r.members + 1 } : r
    );
    await saveRooms(updated);
  }, [rooms, saveRooms]);

  const sendRoomMessage = useCallback(async (roomId: string, text: string) => {
    const myMsg: Message = {
      id: genId(),
      text,
      sender: 'me',
      senderName: 'You',
      timestamp: Date.now(),
    };
    const updated = rooms.map((r) => {
      if (r.id !== roomId) return r;
      return { ...r, messages: [...r.messages, myMsg] };
    });
    await saveRooms(updated);

    // Simulate bot reply after 1.2s
    setTimeout(async () => {
      const botMsg: Message = {
        id: genId(),
        text: randomBotMsg(),
        sender: 'other',
        senderName: randomBot(),
        timestamp: Date.now(),
      };
      setRooms((prev) => {
        const next = prev.map((r) =>
          r.id === roomId ? { ...r, messages: [...r.messages, botMsg] } : r
        );
        AsyncStorage.setItem(ROOMS_KEY, JSON.stringify(next));
        return next;
      });
    }, 1200);
  }, [rooms, saveRooms]);

  const createPrivateChat = useCallback(async (partnerName: string): Promise<PrivateChat> => {
    // Check if chat with this partner already exists
    const existing = privateChats.find(
      (c) => c.partnerName.toLowerCase() === partnerName.toLowerCase()
    );
    if (existing) return existing;

    const chat: PrivateChat = {
      id: genId(),
      partnerName,
      messages: [
        {
          id: genId(),
          text: `Hi! I'm ${partnerName}. Let's chat! 😊`,
          sender: 'other',
          senderName: partnerName,
          timestamp: Date.now(),
        },
      ],
      createdAt: Date.now(),
    };
    await saveChats([chat, ...privateChats]);
    return chat;
  }, [privateChats, saveChats]);

  const sendPrivateMessage = useCallback(async (chatId: string, text: string) => {
    const myMsg: Message = {
      id: genId(),
      text,
      sender: 'me',
      senderName: 'You',
      timestamp: Date.now(),
    };
    const updated = privateChats.map((c) =>
      c.id === chatId ? { ...c, messages: [...c.messages, myMsg] } : c
    );
    await saveChats(updated);

    // Simulate partner reply
    setTimeout(async () => {
      const chat = privateChats.find((c) => c.id === chatId);
      const partnerName = chat?.partnerName ?? 'Friend';
      const botMsg: Message = {
        id: genId(),
        text: randomBotMsg(),
        sender: 'other',
        senderName: partnerName,
        timestamp: Date.now(),
      };
      setPrivateChats((prev) => {
        const next = prev.map((c) =>
          c.id === chatId ? { ...c, messages: [...c.messages, botMsg] } : c
        );
        AsyncStorage.setItem(PRIVATE_CHATS_KEY, JSON.stringify(next));
        return next;
      });
    }, 1500);
  }, [privateChats, saveChats]);

  const getRoom = useCallback((id: string) => rooms.find((r) => r.id === id), [rooms]);
  const getPrivateChat = useCallback((id: string) => privateChats.find((c) => c.id === id), [privateChats]);

  return (
    <RoomContext.Provider
      value={{
        rooms,
        privateChats,
        loading,
        createRoom,
        deleteRoom,
        sendRoomMessage,
        joinRoom,
        createPrivateChat,
        sendPrivateMessage,
        getRoom,
        getPrivateChat,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
}

export function useRooms() {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error('useRooms must be used inside RoomProvider');
  return ctx;
}
