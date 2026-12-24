import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { notificationApi } from '../api/endpoints';
import { getAccessToken } from '../api/client';
import { SOCKET_URL } from '../utils/constants';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const notificationsRef = useRef(notifications);

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await notificationApi.getUnreadCount();
      setUnreadCount(typeof data?.count === 'number' ? data.count : 0);
    } catch {
      // silent background failure
    }
  }, [isAuthenticated]);

  const fetchNotifications = useCallback(
    async ({ page = 1, limit = 20 } = {}) => {
      if (!isAuthenticated) {
        setNotifications([]);
        return null;
      }
      setLoading(true);
      try {
        const data = await notificationApi.getAll({ page, limit });
        if (page === 1) {
          setNotifications(data?.notifications || []);
        }
        return data;
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated]
  );

  const markAsRead = useCallback(async (id) => {
    const res = await notificationApi.markAsRead(id);
    setNotifications((prev) =>
      prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    return res;
  }, []);

  const markAllAsRead = useCallback(async () => {
    const res = await notificationApi.markAllAsRead();
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    return res;
  }, []);

  const deleteNotification = useCallback(async (id) => {
    const target = notificationsRef.current.find((n) => n._id === id);
    const res = await notificationApi.remove(id);
    setNotifications((prev) => prev.filter((item) => item._id !== id));
    if (target && !target.isRead) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    return res;
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      setConnected(false);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    fetchUnreadCount();

    let cancelled = false;
    let activeSocket = null;

    import('socket.io-client')
      .then(({ io }) => {
        if (cancelled) return;
        const socket = io(SOCKET_URL || undefined, {
          withCredentials: true,
          auth: (cb) => {
            const token = getAccessToken();
            cb(token ? { token } : {});
          },
          transports: ['websocket', 'polling'],
          reconnectionAttempts: 5,
        });

        activeSocket = socket;
        socketRef.current = socket;

        socket.on('connect', () => setConnected(true));
        socket.on('disconnect', () => setConnected(false));
        socket.on('connect_error', () => setConnected(false));

        socket.on('notification', (payload) => {
          if (!payload) return;
          setNotifications((prev) => {
            if (prev.some((n) => n._id && n._id === payload._id)) return prev;
            return [payload, ...prev];
          });
          setUnreadCount((prev) => prev + 1);
          toast.info(payload.message || 'You have a new update.', payload.title || 'Notification');
        });
      })
      .catch(() => {
        if (!cancelled) setConnected(false);
      });

    return () => {
      cancelled = true;
      if (activeSocket) {
        activeSocket.disconnect();
      }
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, user?.id, fetchUnreadCount, toast]);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      connected,
      fetchNotifications,
      fetchUnreadCount,
      markAsRead,
      markAllAsRead,
      deleteNotification,
    }),
    [
      notifications,
      unreadCount,
      loading,
      connected,
      fetchNotifications,
      fetchUnreadCount,
      markAsRead,
      markAllAsRead,
      deleteNotification,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
}
