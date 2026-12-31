import { Moon, Sun } from "lucide-react";
import { APP_STRINGS } from "@/app/config/strings";
import { useTheme } from "@/app/providers/theme-context";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={isDark ? APP_STRINGS.switchToLightTheme : APP_STRINGS.switchToDarkTheme}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
