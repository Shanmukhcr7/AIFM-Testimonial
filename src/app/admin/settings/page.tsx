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
    CONNECTED: "bg-[#EAF8F1] text-[#16A36A]",
    "ACTION REQUIRED": "bg-amber-50 text-amber-700",
    "NOT CONNECTED": "bg-red-50 text-red-700",
  }[status];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${styles}`}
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
        <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-ropa-sans)] text-2xl font-normal text-[#172033] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          System connections and configuration status.
        </p>
      </div>

      {driveCallbackStatus === "connected" && (
        <div className="flex items-center gap-2 rounded-xl border border-[#16A36A]/30 bg-[#EAF8F1] p-4 text-sm text-[#16A36A]">
          <CheckCircle2 className="h-4 w-4" />
          Google Drive connected successfully.
        </div>
      )}

      {driveCallbackStatus === "error" && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Google Drive authorization failed ({driveCallbackReason || "unknown"}).
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {settings && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <HardDrive className="h-5 w-5 text-[#5277E8]" />
                <h2 className="text-base font-semibold text-[#172033]">
                  Google Drive Storage
                </h2>
              </div>
              <StatusBadge status={settings.googleDrive.status} />
            </div>

            <div className="space-y-2 text-xs text-[#64748B]">
              <p>
                <span className="text-[#94A3B8]">Destination Folder:</span>{" "}
                {settings.googleDrive.destinationFolder}
              </p>
              <p>
                <span className="text-[#94A3B8]">Connected Account:</span>{" "}
                {settings.googleDrive.connectedEmail ?? "Not authorized"}
              </p>
              {settings.googleDrive.error && (
                <p className="text-amber-700">{settings.googleDrive.error}</p>
              )}
            </div>

            <Button
              variant="outline"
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

          <Card className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-[#5277E8]" />
                <h2 className="text-base font-semibold text-[#172033]">
                  Submission Storage
                </h2>
              </div>
              <StatusBadge status={settings.storage.status} />
            </div>

            <div className="space-y-2 text-xs text-[#64748B]">
              <p>
                <span className="text-[#94A3B8]">Engine:</span>{" "}
                {settings.storage.engine}
              </p>
              <p className="flex items-center gap-1.5 pt-1 text-[#94A3B8]">
                <Info className="h-3.5 w-3.5" />
                {settings.app.name} v{settings.app.version} ({settings.app.environment})
              </p>
            </div>
          </Card>

          <Card className="space-y-3 p-6 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <MessageCircle className="h-5 w-5 text-[#16A36A]" />
              <h2 className="text-base font-semibold text-[#172033]">
                WhatsApp Notification Target
              </h2>
            </div>

            <p className="text-xs text-[#64748B]">
              <span className="text-[#94A3B8]">Destination Number:</span>{" "}
              <span className="font-mono font-medium text-[#172033]">
                {settings.whatsappNumber}
              </span>
            </p>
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
            <Loader2 className="h-7 w-7 animate-spin text-[#5277E8]" />
          </div>
        }
      >
        <SettingsContent />
      </Suspense>
    </AdminShell>
  );
}
