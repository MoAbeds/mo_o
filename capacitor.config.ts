import { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.aiscaleops.apexos",
  appName: "APEX OS",
  webDir: "out",
  server: {
    url: "https://apex-os.railway.app",
    cleartext: false,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
    Camera: {
      webUseInput: true,
    },
  },
};

export default config;
