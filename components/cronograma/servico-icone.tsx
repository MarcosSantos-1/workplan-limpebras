import { Droplets, Shovel, Sofa, type LucideIcon } from "lucide-react";

/** Ícone e cor de cada serviço (para menus, títulos e filtros). */
export const SERVICO_UI: Record<string, { icon: LucideIcon; dot: string; pill: string }> = {
  GO: { icon: Sofa, dot: "bg-emerald-500 shadow-emerald-500/40", pill: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  MT: { icon: Shovel, dot: "bg-orange-500 shadow-orange-500/40", pill: "border-orange-500/30 bg-orange-500/15 text-orange-700 dark:text-orange-300" },
  BL: { icon: Droplets, dot: "bg-sky-500 shadow-sky-500/40", pill: "border-sky-500/30 bg-sky-500/15 text-sky-700 dark:text-sky-300" },
};

export function servicoIcone(codigo: string): LucideIcon {
  return SERVICO_UI[codigo]?.icon ?? Sofa;
}
