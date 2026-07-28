// // config/firebase.ts
// import {
//   initializeApp,
//   getApps,
//   getApp,
// } from "firebase/app";

// import AsyncStorage from "@react-native-async-storage/async-storage";
// import {
//   initializeAuth,
//   getAuth,
//   getReactNativePersistence,
// } from "firebase/auth";
// import { getFirestore } from "firebase/firestore";
// import { getStorage } from "firebase/storage";

// const firebaseConfig = {
//   apiKey:            "AIzaSyC2ZCPyARTdjAHlxBhMPCOHwazo9TyLwj8",
//   authDomain:        "chatvpn-3af96.firebaseapp.com",
//   projectId:         "chatvpn-3af96",
//   storageBucket:     "chatvpn-3af96.firebasestorage.app",
//   messagingSenderId: "241185489670",
//   appId:             "1:241185489670:web:c7623f779180e1acb41487",
//   measurementId:     "G-F9SJ1CTMWH",
// };

// const appAlreadyExists = getApps().length > 0;
// console.log("[Firebase] Already exists:", appAlreadyExists);

// const app = appAlreadyExists
//   ? getApp()
//   : initializeApp(firebaseConfig);

// // ✅ Wrap in try/catch to see exact error
// let auth: any;
// try {
//   auth = appAlreadyExists
//     ? getAuth(app)
//     : initializeAuth(app, {
//         persistence: getReactNativePersistence(AsyncStorage),
//       });
//   console.log("[Firebase] Auth initialized successfully");
// } catch (e: any) {
//   console.error("[Firebase] Auth init failed:", e.message);
//   // ✅ Fallback — init without persistence
//   auth = getAuth(app);
//   console.log("[Firebase] Auth fallback used");
// }

// export { auth };
// export const db      = getFirestore(app);
// export const storage = getStorage(app);
// export default app;

// config/firebase.ts
import {
  initializeApp,
  getApps,
  getApp,
} from "firebase/app";

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  initializeAuth,
  getAuth,
  // @ts-ignore
  getReactNativePersistence,
} from "firebase/auth";

// ✅ Use initializeFirestore instead of getFirestore
import {
  initializeFirestore,
  getFirestore,
} from "firebase/firestore";

import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey:            "AIzaSyC2ZCPyARTdjAHlxBhMPCOHwazo9TyLwj8",
  authDomain:        "chatvpn-3af96.firebaseapp.com",
  projectId:         "chatvpn-3af96",
  storageBucket:     "chatvpn-3af96.firebasestorage.app",
  messagingSenderId: "241185489670",
  appId:             "1:241185489670:web:c7623f779180e1acb41487",
  measurementId:     "G-F9SJ1CTMWH",
};

const appAlreadyExists = getApps().length > 0;
console.log("[Firebase] Already initialized:", appAlreadyExists);

const app = appAlreadyExists ? getApp() : initializeApp(firebaseConfig);

export const auth = appAlreadyExists
  ? getAuth(app)
  : initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });

// ✅ KEY FIX — forces long polling instead of WebSocket
// Fixes WebChannel transport errors on React Native / mobile networks
export const db = appAlreadyExists
  ? getFirestore(app)
  : initializeFirestore(app, {
      experimentalForceLongPolling: true,
      experimentalAutoDetectLongPolling: false,
    });

export const storage = getStorage(app);
export default app;