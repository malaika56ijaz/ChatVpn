import { initializeApp } from "firebase/app";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  initializeAuth,
  getReactNativePersistence,
} from "firebase/auth";

import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC2ZCPyARTdjAHlxBhMPCOHwazo9TyLwj8",
  authDomain: "chatvpn-3af96.firebaseapp.com",
  projectId: "chatvpn-3af96",
  storageBucket: "chatvpn-3af96.firebasestorage.app",
  messagingSenderId: "241185489670",
  appId: "1:241185489670:web:c7623f779180e1acb41487",
  measurementId: "G-F9SJ1CTMWH",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
export const storage = getStorage(app);