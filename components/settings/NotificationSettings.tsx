"use client";
import { useState, useEffect } from "react";

import {
  Bell,
  Mail,
  Smartphone,
  Loader2,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { urlBase64ToUint8Array } from "@/lib/notifications/sw-utils";

export function NotificationSettings() {
  const [preferences, setPreferences] = useState<any>({
    email_digest_enabled: true,
    push_enabled: false,
    in_app_enabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pushStatus, setPushStatus] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const supabase = createClient();

  useEffect(() => {
    loadPreferences();
    if ("Notification" in window) {
      setPushStatus(Notification.permission);
    } else {
      setPushStatus("unsupported");
    }
  }, []);

  const loadPreferences = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (data) setPreferences(data);
    setLoading(false);
  };

  const updatePreference = async (key: string, value: boolean) => {
    setPreferences((prev: any) => ({ ...prev, [key]: value }));
    setSaving(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("notification_preferences")
        .upsert({ user_id: user.id, [key]: value });
    }
    setSaving(false);
  };

  const handlePushToggle = async (enabled: boolean) => {
    if (!enabled) {
      // Unsubscribe
      updatePreference("push_enabled", false);
      if ("serviceWorker" in navigator) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          await subscription.unsubscribe();
          await fetch("/api/notifications/subscribe", {
            method: "POST",
            body: JSON.stringify({ subscription, action: "unsubscribe" }),
            headers: { "Content-Type": "application/json" },
          });
        }
      }
      return;
    }

    // Request Subscribe
    if (!("Notification" in window))
      return alert("Browser does not support push notifications.");

    const permission = await Notification.requestPermission();
    setPushStatus(permission);

    if (permission === "granted") {
      try {
        const registration = await navigator.serviceWorker.ready;
        const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

        if (!publicVapidKey || publicVapidKey === "dummy_public_key") {
          console.warn(
            "VAPID Key missing. Push subscription skipped globally, but DB flag updated for logic.",
          );
          updatePreference("push_enabled", true);
          return;
        }

        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicVapidKey),
        });

        await fetch("/api/notifications/subscribe", {
          method: "POST",
          body: JSON.stringify({ subscription, action: "subscribe" }),
          headers: { "Content-Type": "application/json" },
        });

        updatePreference("push_enabled", true);
      } catch (error) {
        console.error("Failed to subscribe the user: ", error);
        alert("Could not enable push notifications. Check browser settings.");
        updatePreference("push_enabled", false);
      }
    } else {
      updatePreference("push_enabled", false);
    }
  };

  if (loading)
    return (
      <div className="flex p-8 justify-center">
        <Loader2 className="animate-spin text-gray-500" />
      </div>
    );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Notifications</h2>
          <p className="text-sm text-gray-500">
            Manage how APEX OS alerts you about activity
          </p>
        </div>
        {saving && <Loader2 className="animate-spin text-indigo-600 w-5 h-5" />}
      </div>

      <div className="divide-y divide-gray-50">
        {/* Email Digest */}
        <div className="p-6 flex items-center justify-between">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Daily Email Digest</h3>
              <p className="text-sm text-gray-500">
                A rollup of yesterday's tasks completed, incoming revenue, and
                emails.
              </p>
            </div>
          </div>
          <div>
            <button
              onClick={() =>
                updatePreference(
                  "email_digest_enabled",
                  !preferences.email_digest_enabled,
                )
              }
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.email_digest_enabled ? "bg-indigo-600" : "bg-gray-200"}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.email_digest_enabled ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
          </div>
        </div>

        {/* Web Push */}
        <div className="p-6 flex items-center justify-between">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">
                Browser Push Notifications
              </h3>
              <p className="text-sm text-gray-500 mb-2">
                Real-time alerts for critical events, even when the dashboard is
                closed.
              </p>
              {pushStatus === "denied" && (
                <div className="inline-flex items-center gap-1.5 text-xs text-red-600 font-medium bg-red-50 px-2 py-1 rounded">
                  <ShieldAlert size={14} /> Permission Blocked by Browser
                </div>
              )}
              {pushStatus === "granted" && preferences.push_enabled && (
                <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-medium bg-emerald-50 px-2 py-1 rounded">
                  <ShieldCheck size={14} /> Active on this device
                </div>
              )}
            </div>
          </div>
          <div>
            <button
              onClick={() => handlePushToggle(!preferences.push_enabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.push_enabled ? "bg-blue-600" : "bg-gray-200"}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.push_enabled ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
          </div>
        </div>

        {/* In-App */}
        <div className="p-6 flex items-center justify-between">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-gray-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">
                In-App Notifications
              </h3>
              <p className="text-sm text-gray-500">
                Alerts inside the APEX OS Command Center.
              </p>
            </div>
          </div>
          <div>
            <button
              onClick={() =>
                updatePreference("in_app_enabled", !preferences.in_app_enabled)
              }
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${preferences.in_app_enabled ? "bg-gray-900" : "bg-gray-200"}`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${preferences.in_app_enabled ? "translate-x-6" : "translate-x-1"}`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
