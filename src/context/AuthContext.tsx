// context/AuthContext.tsx
import { createContext, useContext, useEffect, useState } from "react";
import React from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/config/firebase";

type AuthContextType = {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  loading: boolean;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  loading: true,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // ✅ Only ONE listener — removed the duplicate useEffect
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      console.log("[AuthContext] auth object:", auth);
      console.log('[AuthContext] Auth state changed:', u?.uid ?? 'null');
      setUser(u);
      setLoading(false);

      if (u?.uid) {
        // Register for Expo Push Notifications asynchronously
        import('../service/pushNotificationService')
          .then(({ registerForPushNotificationsAsync }) => {
            registerForPushNotificationsAsync(u.uid);
          })
          .catch((err) => console.error('[AuthContext] Failed to register push token:', err));
      }
    });
    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);