import { BiometricAuth, BiometricAuthPlugin } from "capacitor-biometric-auth";
import { Capacitor } from "@capacitor/core";
import { toast } from "sonner";

export const configureBiometrics = async () => {
  if (!Capacitor.isNativePlatform()) return true;

  try {
    const available = await (BiometricAuth as any).checkBiometry();

    if (available.isAvailable) {
      const authResult = await (BiometricAuth as any).authenticate({
        reason: "Unlock APEX OS Secure Session",
        cancelTitle: "Cancel",
        allowDeviceCredential: true,
      });

      if (authResult.hasVerified) {
        return true;
      } else {
        toast.error("Biometric authentication failed. Please sign in again.");
        return false;
      }
    }

    // If device has no biometrics configured, we bypass (fall back to standard session cookie check)
    return true;
  } catch (e) {
    console.error("Biometric auth error", e);
    return false;
  }
};
