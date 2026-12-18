import {
  Award,
  Briefcase,
  Camera,
  Clapperboard,
  Drama,
  Film,
  Gamepad2,
  Heart,
  Landmark,
  Laugh,
  Medal,
  Megaphone,
  Mic,
  Music,
  Palette,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Tv,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { CategoryIconName, CategoryTone } from "@/data/catalogue";

const icons: Record<string, LucideIcon> = {
  award: Award,
  briefcase: Briefcase,
  camera: Camera,
  clapperboard: Clapperboard,
  drama: Drama,
  film: Film,
  "gamepad-2": Gamepad2,
  heart: Heart,
  landmark: Landmark,
  laugh: Laugh,
  medal: Medal,
  megaphone: Megaphone,
  mic: Mic,
  music: Music,
  palette: Palette,
  sparkles: Sparkles,
  star: Star,
  "trending-up": TrendingUp,
  trophy: Trophy,
  tv: Tv,
  wallet: Wallet,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: CategoryIconName;
  className?: string;
}) {
  const Icon = icons[name.toLowerCase()] ?? Sparkles;
  return <Icon className={className} aria-hidden />;
}

/**
 * Accent recipes per category. Full class strings keep Tailwind's scanner happy.
 * Everything stays inside the cobalt/amber HEYLO palette with a little variety.
 */
export const categoryTone: Record<
  CategoryTone,
  { icon: string; soft: string; glow: string }
> = {
  blue: {
    icon: "text-brand",
    soft: "bg-brand-soft",
    glow: "bg-brand/15",
  },
  violet: {
    icon: "text-violet-600 dark:text-violet-300",
    soft: "bg-violet-500/10",
    glow: "bg-violet-500/15",
  },
  sky: {
    icon: "text-sky-600 dark:text-sky-300",
    soft: "bg-sky-500/10",
    glow: "bg-sky-500/15",
  },
  rose: {
    icon: "text-rose-600 dark:text-rose-300",
    soft: "bg-rose-500/10",
    glow: "bg-rose-500/15",
  },
  emerald: {
    icon: "text-emerald-600 dark:text-emerald-300",
    soft: "bg-emerald-500/10",
    glow: "bg-emerald-500/15",
  },
  amber: {
    icon: "text-amber-600 dark:text-amber-300",
    soft: "bg-amber-500/10",
    glow: "bg-amber-500/15",
  },
  fuchsia: {
    icon: "text-fuchsia-600 dark:text-fuchsia-300",
    soft: "bg-fuchsia-500/10",
    glow: "bg-fuchsia-500/15",
  },
};
