import { Timestamp } from "firebase/firestore";

export interface UserModel {
  uid: string;
  fullName: string;
  username: string;
  email: string;
  photoURL: string;
  status: "online" | "offline";
  lastSeen: Timestamp;
  createdAt: Timestamp;
}