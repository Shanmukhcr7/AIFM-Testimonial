"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Database,
  HardDrive,
  Info,
  Loader2,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface SettingsData {
  whatsappNumber: string;
  googleDrive: {
    status: "CONNECTED" | "NOT CONNECTED" | "ACTION REQUIRED";
    connectedEmail: string | null;
    destinationFolder: string;
    parentFolderIdSet: boolean;
    error: string | null;
  };
  storage: {
    status: "CONNECTED" | "NOT CONNECTED";
    engine: string;
  };
  app: {
    name: string;
    brand: string;
    version: string;
    environment: string;
  };
}

function StatusBadge({
  status,
}: {
  status: "CONNECTED" | "NOT CONNECTED" | "ACTION REQUIRED";
}) {
  const styles = {
    CONNECTED: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    "ACTION REQUIRED": "border-amber-500/30 bg-amber-500/15 text-amber-300",
    "NOT CONNECTED": "border-red-500/30 bg-red-500/15 text-red-300",
  }[status];

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles}`}
    >
      {status}
    </span>
  );
}

function SettingsContent() {
  const searchParams = useSearchParams();
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reconnecting, setReconnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const driveCallbackStatus = searchParams.get("drive");
  const driveCallbackReason = searchParams.get("reason");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/settings");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load settings.");
        if (active) setSettings(data);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Error loading settings.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  async function handleReconnectDrive() {
    setReconnecting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/drive/auth");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to start OAuth flow.");
      window.location.href = data.authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "OAuth error.");
      setReconnecting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-ropa-sans)] text-2xl font-bold tracking-wide text-white sm:text-3xl">
          SYSTEM SETTINGS &amp; STATUS
        </h1>
        <p className="mt-1 text-sm text-white/60">
          Verify integrations for Google Drive, local storage, and WhatsApp.
        </p>
      </div>

      {driveCallbackStatus === "connected" && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          Google Drive connected and refresh token stored securely on the server.
        </div>
      )}

      {driveCallbackStatus === "error" && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          Google Drive authorization failed ({driveCallbackReason || "unknown"}).
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {settings && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* Google Drive */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <HardDrive className="h-5 w-5 text-[#3B82F6]" />
                <h2 className="text-base font-semibold text-white">
                  Google Drive Storage
                </h2>
              </div>
              <StatusBadge status={settings.googleDrive.status} />
            </div>

            <div className="space-y-2 text-xs text-white/70">
              <p>
                <span className="text-white/45">Destination Folder:</span>{" "}
                {settings.googleDrive.destinationFolder}
              </p>
              <p>
                <span className="text-white/45">Connected Account:</span>{" "}
                {settings.googleDrive.connectedEmail ?? "Not authorized"}
              </p>
              {settings.googleDrive.error && (
                <p className="text-amber-300">{settings.googleDrive.error}</p>
              )}
            </div>

            <Button
              variant="secondary"
              size="sm"
              loading={reconnecting}
              onClick={handleReconnectDrive}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {settings.googleDrive.status === "CONNECTED"
                ? "Reconnect Google Drive"
                : "Connect Google Drive"}
            </Button>
          </Card>

          {/* Local Storage */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-[#8B5CF6]" />
                <h2 className="text-base font-semibold text-white">
                  Submission Database
                </h2>
              </div>
              <StatusBadge status={settings.storage.status} />
            </div>

            <div className="space-y-2 text-xs text-white/70">
              <p>
                <span className="text-white/45">Storage Engine:</span>{" "}
                {settings.storage.engine}
              </p>
              <p className="flex items-center gap-1.5 pt-1 text-white/50">
                <Info className="h-3.5 w-3.5" />
                {settings.app.name} v{settings.app.version} ({settings.app.environment})
              </p>
            </div>
          </Card>

          {/* WhatsApp */}
          <Card className="p-6 space-y-4 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <MessageCircle className="h-5 w-5 text-[#25D366]" />
              <h2 className="text-base font-semibold text-white">
                WhatsApp Notification Target
              </h2>
            </div>

            <div className="space-y-2 text-xs text-white/70">
              <p>
                <span className="text-white/45">Destination Number:</span>{" "}
                <span className="font-mono text-white">
                  {settings.whatsappNumber}
                </span>
              </p>
              <p className="text-white/50">
                Configured via the <code className="text-[#3B82F6]">WHATSAPP_NUMBER</code>{" "}
                environment variable.
              </p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <AdminShell>
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-7 w-7 animate-spin text-[#3B82F6]" />
          </div>
        }
      >
        <SettingsContent />
      </Suspense>
    </AdminShell>
  );
}
