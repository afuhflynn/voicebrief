"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size={compact ? "icon-sm" : "sm"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle color theme"
      className={compact ? "text-muted-foreground hover:text-foreground" : "justify-start gap-2 text-muted-foreground hover:text-foreground"}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
      {!compact && (
        <span className="text-xs">{isDark ? "Light mode" : "Dark mode"}</span>
      )}
    </Button>
  );
}
