export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

type Rgb = [number, number, number];

/** --color-ink。モチーフ色を混ぜてサイトのトーンに寄せる */
const INK: Rgb = [0x16, 0x24, 0x3a];

/** モチーフ色が未設定の大会に使う季節の色。同じ季節が並んでも単調にならないよう、都道府県で色味を変える */
const SEASON_COLORS: Record<Season, string[]> = {
  spring: ['#8a4a63', '#7a4f78', '#5f6b3c'],
  summer: ['#1f6a73', '#2a6b52', '#2b5f8a'],
  autumn: ['#8c4a2a', '#7a5a24', '#7a3540'],
  winter: ['#1d4373', '#4a4568', '#2f5560'],
};

/** 帯の上の白文字が読めるコントラスト比（WCAG AA は 4.5） */
const MIN_CONTRAST = 5;

export function getSeason(date: string): Season {
  const month = parseInt(date.split('-')[1], 10);
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

function contrastWithWhite(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

/** カード上部の帯の色。モチーフ色を墨色と混ぜ、白文字が読める濃さに落とす。未設定なら季節と都道府県の色 */
export function getRaceBandColor(
  { motif_color, date, prefecture }: { motif_color: string | null; date: string; prefecture: string },
): string {
  if (!motif_color || !/^#[0-9a-f]{6}$/i.test(motif_color)) {
    const colors = SEASON_COLORS[getSeason(date)];
    return colors[(parseInt(prefecture, 10) || 0) % colors.length];
  }

  const base = [1, 3, 5].map((i) => parseInt(motif_color.slice(i, i + 2), 16));
  const mix = (ratio: number) => base.map((v, i) => Math.round(v * ratio + INK[i] * (1 - ratio))) as Rgb;

  let ratio = 0.65;
  while (ratio > 0 && contrastWithWhite(mix(ratio)) < MIN_CONTRAST) ratio -= 0.05;
  return `#${mix(Math.max(ratio, 0)).map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
