"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getAdminAuthSession, clearAdminAuthSession } from "@/services/applications";
import { verifyAdminGuardSession } from "@/components/admin/adminAuthFlow";
import { Loader2 } from "lucide-react";

export default function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    async function verifyAdmin() {
      try {
        const result = await verifyAdminGuardSession({
          pathname,
          getSession: getAdminAuthSession,
          clearSession: clearAdminAuthSession,
          fetchFn: (input, init) => fetch(input, init),
          signal: controller.signal,
        });

        if (!isMounted) return;

        if (result.status === "authorized") {
          setAuthorized(true);
        } else {
          setAuthorized(false);
          router.replace(result.redirectTo);
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        if (!isMounted) return;
        setAuthorized(false);
        router.replace(`/admin/login?redirect=${encodeURIComponent(pathname || "/admin/overview")}&reason=network_error`);
      }
    }

    verifyAdmin();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [router, pathname]);

  if (authorized === null) {
    return (
      <div className="min-h-screen bg-[#071321] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-400">جاري التحقق من صلاحيات الإدارة عبر السيرفر...</p>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  return <>{children}</>;
}
