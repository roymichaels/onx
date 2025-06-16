/* prettier-ignore */
/* ChatContext – real-time inbox for "thecongress" + normal per-user chats */

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo
} from 'react';
import { gun, user as gunUser } from '../common/gun';
import { useAdmin } from './AdminContext'; // Access admin state and helpers
import { v4 as uuid } from 'uuid';
import 'gun/sea';
import 'gun/axe';

const user = gun.user();

export { gun, user };

const ChatContext = createContext();

// Username reserved for the admin account
const ADMIN_USERNAME = 'thecongress';

export const ChatProvider = ({ children }) => {
  const { isAdmin } = useAdmin();
  const [me, setMe] = useState(null);
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState({});
  const [aliasMap, setAliasMap] = useState({});
  const [avatarMap, setAvatarMap] = useState({});

  // Move clearAuthState here as a memoized callback
  const clearAuthState = useCallback(() => {
    // Clear Gun user
    if (user.is) {
      user.leave();
    }

    // Clear session storage
    sessionStorage.clear();

    // Clear localStorage items
    const keysToRemove = ['gun', 'chat', 'user'];
    keysToRemove.forEach((key) => localStorage.removeItem(key));

    // Clear Gun listeners
    gun.get('~').off();
    gun.get('users').off();
    gun.get('chats').off();

    // Reset state
    setMe(null);
    setChats([]);
    setMessages({});
    setAliasMap({});
    setAvatarMap({});
  }, []);

  const clearUnread = useCallback(
    (chatId) => {
      if (!me?.id) return;
      gun.get(`chats/${me.id}`).get(chatId).put({ unreadCount: 0 });
    },
    [me?.id]
  );

  const isSelfChat = (chatId, userId) => {
    if (!chatId || !userId) return false;
    const [user1, user2] = chatId.split('|');
    return user1 === user2 && user1 === userId;
  };

  const upsertChat = useCallback(
    (chatId, meta) => {
      if (!me?.id) return;

      setChats((prev) => {
        const existing = prev.find((c) => c.id === chatId);
        if (existing) {
          return prev.map((c) =>
            c.id === chatId ? { ...c, ...meta, id: chatId } : c
          );
        } else {
          return [...prev, { id: chatId, ...meta }];
        }
      });

      gun
        .get(`chats/${me.id}`)
        .get(chatId)
        .put({
          ...meta,
          id: chatId,
          updatedAt: Date.now(),
        });
    },
    [me?.id]
  );

  const sendMessage = useCallback(
    async (chatId, text) => {
      if (!me || !chatId || !text) return;

      const messageData = {
        id: Date.now().toString(),
        sender: me.id,
        text,
        timestamp: Date.now(),
      };

      try {
        await gun
          .get('chats')
          .get(chatId)
          .get('messages')
          .get(messageData.id)
          .put(messageData);

        // Update last message
        await gun.get('chats').get(chatId).put({
          lastMessageText: text,
          lastMessageTime: messageData.timestamp,
        });
      } catch (error) {
        console.error('Error sending message:', error);
        throw error;
      }
    },
    [me, gun]
  );

  const startChatWith = useCallback(
    (partnerId) => {
      if (!me?.id || !partnerId) {
        console.error('Missing user ID or partner ID');
        return null;
      }

      // Sort IDs for consistent chat ID
      const chatId = [me.id, partnerId].sort().join('|');

      // Create chat structure
      gun
        .get('chats')
        .get(chatId)
        .put({
          createdAt: Date.now(),
          participants: {
            [me.id]: true,
            [partnerId]: true,
          },
        });

      // Index for both users
      gun.get(`users/${me.id}/chats`).get(chatId).put({
        id: chatId,
        lastActive: Date.now(),
      });

      gun.get(`users/${partnerId}/chats`).get(chatId).put({
        id: chatId,
        lastActive: Date.now(),
      });

      return chatId;
    },
    [me?.id]
  );

  const getIdentity = useCallback(
    async (userId) => {
      if (!userId || aliasMap[userId]) return;

      try {
        // Get user alias
        gun
          .get(`~${userId}`)
          .get('alias')
          .on((alias) => {
            if (alias) {
              setAliasMap((prev) => ({ ...prev, [userId]: alias }));
            }
          });

        // Get user avatar
        gun
          .get(`~${userId}`)
          .get('profile_img')
          .on((avatar) => {
            if (avatar) {
              setAvatarMap((prev) => ({ ...prev, [userId]: avatar }));
            }
          });
      } catch (error) {
        console.error('Error fetching identity:', error);
      }
    },
    [aliasMap]
  );

  /* ───────────  auth functions  ─────────── */
  const login = useCallback(
    async (username, password) => {
      try {
        // Clear existing state
        clearAuthState();

        // Special handling for admin
        if (username === ADMIN_USERNAME) {
          console.log('Admin login attempt');
        }

        const ack = await authenticateUser(username, password);

        if (!ack || !user.is) {
          throw new Error('Authentication failed');
        }

        const userData = {
          id: user.is.pub,
          alias: username,
          isAdmin: username === ADMIN_USERNAME,
        };

        // Set up admin data if needed
        if (username === ADMIN_USERNAME) {
          await gun.get(`~${user.is.pub}`).put({
            alias: username,
            isAdmin: true,
            adminSince: Date.now(),
          });
        }

        setMe(userData);
        return { success: true, data: userData };
      } catch (error) {
        console.error('Login failed:', error);
        clearAuthState();
        return { success: false, error: error.message };
      }
    },
    [clearAuthState]
  );

  const register = useCallback(async (alias, password) => {
    return new Promise((resolve) => {
      user.create(alias, password, (ack) => {
        if (ack.err) {
          console.error('Registration failed:', ack.err);
          resolve({ success: false, error: ack.err });
        } else {
          user.auth(alias, password, (authAck) => {
            if (authAck.err) {
              resolve({ success: false, error: authAck.err });
            } else {
              // Index user properly
              gun.get('users').set({
                pub: user.is.pub,
                alias: alias,
                createdAt: Date.now(),
              });

              resolve({ success: true });
            }
          });
        }
      });
    });
  }, []);

  const logout = useCallback(() => {
    user.leave();
    setMe(null);
    setChats([]);
    setMessages({});
    console.log('User logged out');
  }, []);

  useEffect(() => {
    clearAuthState();
    return () => {
      clearAuthState();
    };
  }, [clearAuthState]);

  useEffect(() => {
    if (!me?.id) return;

    console.log('Setting up user session:', me);

    // Special handling for admin
    if (me.alias === ADMIN_USERNAME) {
      console.log('Admin user authenticated');

      // Ensure admin data is set
      gun.get(`~${me.id}`).put({
        alias: ADMIN_USERNAME,
        isAdmin: true,
        adminSince: Date.now(),
      });
    }

    console.log(`Loading chats for user: ${me.alias} (${me.id})`);

    const chatRef = gun.get(`users/${me.id}/chats`);

    const unsub = chatRef.map().on((chatData, chatId) => {
      if (!chatData || chatId === '_') return;

      // Check if this is a saved messages chat
      const isSaved = isSelfChat(chatId, me.id);

      console.log('Chat update received:', { chatId, chatData, isSaved });

      setChats((prev) => {
        const existing = prev.find((c) => c.id === chatId);
        if (existing && existing.lastMessageTime >= chatData.lastMessageTime) {
          return prev;
        }

        const updated = prev.filter((c) => c.id !== chatId);
        return [
          ...updated,
          {
            ...chatData,
            id: chatId,
            isSavedMessages: isSaved,
            // Don't show unread count for saved messages
            unreadCount: isSaved ? 0 : chatData.unreadCount || 0,
          },
        ].sort((a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0));
      });

      // If admin, get sender's identity
      if (isAdmin && chatData.participants) {
        const [user1, user2] = chatId.split('|');
        const senderId = user1 === me.id ? user2 : user1;
        getIdentity(senderId);
      }
    });

    // Special handling for admin user
    if (isAdmin) {
      console.log('Admin user detected, setting up additional listeners');

      // Listen for new chats created with admin
      gun
        .get('users')
        .map()
        .get('chats')
        .map()
        .on((chatData, chatId) => {
          if (!chatData || !chatId || chatId === '_') return;

          const [user1, user2] = chatId.split('|');
          if (user1 === me.id || user2 === me.id) {
            console.log('New chat detected for admin:', chatId);

            setChats((prev) => {
              if (prev.some((c) => c.id === chatId)) return prev;

              return [
                ...prev,
                {
                  id: chatId,
                  ...chatData,
                  participants: {
                    [user1]: true,
                    [user2]: true,
                  },
                },
              ].sort(
                (a, b) => (b.lastMessageTime || 0) - (a.lastMessageTime || 0)
              );
            });

            // Get sender's identity
            const senderId = user1 === me.id ? user2 : user1;
            getIdentity(senderId);
          }
        });
    }

    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [me?.id, me?.alias, isAdmin, getIdentity]);

  const unreadTotal = chats.reduce((sum, chat) => {
    // Skip counting unread messages for saved messages (self chat)
    if (chat.id && isSelfChat(chat.id, me?.id)) return sum;
    return sum + (chat.unreadCount || 0);
  }, 0);

  const contextValue = useMemo(
    () => ({
      chats,
      setChats,
      me,
      isAdmin,
      startChatWith,
      aliasMap,
      avatarMap,
      getIdentity,
      login,
      logout,
      clearAuthState,
      sendMessage,
      clearUnread,
    }),
    [
      chats,
      me,
      isAdmin,
      startChatWith,
      aliasMap,
      avatarMap,
      getIdentity,
      login,
      logout,
      clearAuthState,
      sendMessage,
      clearUnread,
    ]
  );

  return (
    <ChatContext.Provider value={contextValue}>{children}</ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
