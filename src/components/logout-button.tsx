"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/acceso");
    router.refresh();
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={logout}
      className="gap-1.5 rounded-xl text-xs font-medium"
    >
      <LogOut className="h-3.5 w-3.5 text-muted-foreground" />
      Bloquear
    </Button>
  );
}
