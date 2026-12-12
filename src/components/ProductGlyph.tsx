import { Bot, CalendarDays, CheckSquare, LayoutTemplate, Rocket, Sparkles } from 'lucide-react';
import type { ProductIcon } from '../types';

const GLYPHS = {
  sparkles: Sparkles,
  bot: Bot,
  calendar: CalendarDays,
  checklist: CheckSquare,
  layout: LayoutTemplate,
  rocket: Rocket,
} satisfies Record<ProductIcon, typeof Sparkles>;

interface ProductGlyphProps {
  icon: ProductIcon;
  size?: number;
  strokeWidth?: number;
}

export function ProductGlyph({ icon, size = 24, strokeWidth = 1.8 }: ProductGlyphProps) {
  const Glyph = GLYPHS[icon] ?? Sparkles;
  return <Glyph size={size} strokeWidth={strokeWidth} aria-hidden />;
}
