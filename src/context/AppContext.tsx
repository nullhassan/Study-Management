import React, { createContext, useContext, useState, useEffect } from 'react';
import { subscribeToAppDataChanges } from '../utils/realtime';

interface UserProfile {
  name: string;
  email: string;
  avatar: string | null;
}

interface AppContextType {
  user: UserProfile;
  setUser: (user: UserProfile) => void;
  theme: string;
  setTheme: (theme: string) => void;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('userProfile');
    return saved ? JSON.parse(saved) : { name: 'Student', email: 'student@studyhub.com', avatar: null };
  });

  const [theme, setTheme] = useState<string>(() => {
    const saved = localStorage.getItem('theme');
    return saved || 'dark-luxury';
  });

  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    const saved = localStorage.getItem('notificationsEnabled');
    return saved ? JSON.parse(saved) : true;
  });

  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('soundEnabled');
    return saved ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem('userProfile', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem('theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('notificationsEnabled', JSON.stringify(notificationsEnabled));
  }, [notificationsEnabled]);

  useEffect(() => {
    localStorage.setItem('soundEnabled', JSON.stringify(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    const unsubscribe = subscribeToAppDataChanges(() => {
      window.dispatchEvent(new CustomEvent('app-data-changed'));
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    // Sync with backend on initial load
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.user_name) {
          setUser({
            name: data.user_name,
            email: data.email || user.email,
            avatar: data.profile_pic || null
          });
          if (data.theme) setTheme(data.theme);
          if (data.push_notifications !== undefined) {
            const isEnabled = data.push_notifications === 1;
            setNotificationsEnabled(isEnabled);
            
            // If enabled and permission granted, subscribe to push
            if (isEnabled && 'serviceWorker' in navigator && 'Notification' in window && Notification.permission === 'granted') {
              subscribeToPush();
            }
          }
        }
      })
      .catch(err => console.error("Failed to sync settings:", err));
  }, []);

  const subscribeToPush = async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      const res = await fetch('/api/vapidPublicKey');
      const vapidPublicKey = await res.text();
      
      const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });

      await fetch('/api/subscribe', {
        method: 'POST',
        body: JSON.stringify(subscription),
        headers: {
          'content-type': 'application/json'
        }
      });
    } catch (err) {
      console.error('Failed to subscribe to push on load', err);
    }
  };

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  return (
    <AppContext.Provider value={{
      user, setUser,
      theme, setTheme,
      notificationsEnabled, setNotificationsEnabled,
      soundEnabled, setSoundEnabled
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
