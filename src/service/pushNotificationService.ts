import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// Configure notification handling behavior when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Requests notification permissions and retrieves the Expo Push Token.
 * Saves the token to the user's Firestore document.
 */
export async function registerForPushNotificationsAsync(userId: string): Promise<string | null> {
  if (!Device.isDevice) {
    console.log('[PushNotification] Physical device required for push notifications.');
    return null;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[PushNotification] Permission not granted for push notifications.');
      return null;
    }

    const tokenResponse = await Notifications.getExpoPushTokenAsync();
    const token = tokenResponse.data;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#005f6e',
      });
    }

    // Save push token to Firestore user profile
    if (userId && token) {
      await updateDoc(doc(db, 'users', userId), {
        pushToken: token,
        updatedAt: new Date(),
      }).catch((err) => console.error('[PushNotification] Failed to save token to Firestore:', err));
    }

    return token;
  } catch (error) {
    console.error('[PushNotification] Error registering for push notifications:', error);
    return null;
  }
}

/**
 * Sends a push notification to a recipient using Expo's Push API.
 */
export async function sendPushNotification(
  targetPushToken: string,
  title: string,
  body: string,
  data?: Record<string, any>
): Promise<boolean> {
  if (!targetPushToken) return false;

  const message = {
    to: targetPushToken,
    sound: 'default',
    title,
    body,
    data: data || {},
  };

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();
    return result.status === 'ok';
  } catch (error) {
    console.error('[PushNotification] Error sending push notification:', error);
    return false;
  }
}
