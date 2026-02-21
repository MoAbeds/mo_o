import {
  PushNotifications,
  PushNotificationSchema,
  Token,
  ActionPerformed,
} from "@capacitor/push-notifications";
import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";

export const registerNativePush = async (userId: string) => {
  if (!Capacitor.isNativePlatform()) {
    console.log("Push notifications not supported on web natively.");
    return;
  }

  try {
    let permStatus = await PushNotifications.checkPermissions();

    if (permStatus.receive === "prompt") {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== "granted") {
      toast.error("User denied push notification permissions.");
      return;
    }

    // Register with Apple / Google to receive push via APNs/FCM
    await PushNotifications.register();
  } catch (e: any) {
    console.error("Failed to register for push notifications", e);
  }
};

export const setupPushListeners = () => {
  if (!Capacitor.isNativePlatform()) return;

  // On success, we should be able to receive notifications
  PushNotifications.addListener("registration", (token: Token) => {
    console.log("Push registration success, token: " + token.value);
    // TODO: Send this token to APEX OS backend to save in `push_subscriptions`
    // fetch('/api/notifications/subscribe', { method: 'POST', body: JSON.stringify({ token: token.value, platform: Capacitor.getPlatform() }) })
  });

  // Some issue with our setup and push will not work
  PushNotifications.addListener("registrationError", (error: any) => {
    console.error("Error on registration: " + JSON.stringify(error));
  });

  // Show us the notification payload if the app is open on our device
  PushNotifications.addListener(
    "pushNotificationReceived",
    (notification: PushNotificationSchema) => {
      toast("New Notification", {
        description: notification.title + ": " + notification.body,
      });
    },
  );

  // Method called when tapping on a notification
  PushNotifications.addListener(
    "pushNotificationActionPerformed",
    (notification: ActionPerformed) => {
      console.log("Push action performed: " + JSON.stringify(notification));
      const data = notification.notification.data;
      // Deep link routing logic here based on data payload
      if (data.url) {
        window.location.href = data.url;
      }
    },
  );
};
