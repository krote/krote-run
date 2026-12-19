import { describe, it, expect } from 'vitest';
import { getRaceBandColor, getSeason } from '../race-band-color';

/** 白文字とのコントラスト比（WCAG 2.1） */
function contrastWithWhite(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const s = parseInt(hex.slice(i, i + 2), 16) / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

describe('getSeason', () => {
  it('開催月から季節を返す', () => {
    expect(['2027-03-01', '2027-06-01', '2027-09-01', '2027-12-01', '2027-02-28'].map(getSeason))
      .toEqual(['spring', 'summer', 'autumn', 'winter', 'winter']);
  });
});

describe('getRaceBandColor', () => {
  it('motif_color があれば大会ごとに異なる色になる', () => {
    const red = getRaceBandColor({ motif_color: '#dc2626', date: '2027-03-01', prefecture: '13' });
    const blue = getRaceBandColor({ motif_color: '#0284c7', date: '2027-03-01', prefecture: '13' });
    expect(red).toMatch(/^#[0-9a-f]{6}$/);
    expect(red).not.toBe(blue);
  });

  it('motif_color がなければ季節ごとの色になる', () => {
    const colors = ['2027-04-01', '2027-07-01', '2027-10-01', '2027-01-01']
      .map((date) => getRaceBandColor({ motif_color: null, date, prefecture: '13' }));
    expect(new Set(colors).size).toBe(4);
  });

  it('同じ季節でも都道府県で色味が変わる', () => {
    const colors = ['12', '13', '14'].map((prefecture) =>
      getRaceBandColor({ motif_color: null, date: '2027-01-01', prefecture }));
    expect(new Set(colors).size).toBe(3);
  });

  it('不正な値は季節の色に戻す', () => {
    const date = '2027-04-01';
    expect(getRaceBandColor({ motif_color: 'pink', date, prefecture: '13' })).toBe(getRaceBandColor({ motif_color: null, date, prefecture: '13' }));
  });

  it.each(['#ffffff', '#f8fafc', '#fed7aa', '#f9c1cc', '#eab308', '#16a34a', '#000000'])(
    '明るい色（%s）でも白文字が読める濃さにする',
    (motif_color) => {
      expect(contrastWithWhite(getRaceBandColor({ motif_color, date: '2027-04-01', prefecture: '13' }))).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(['2027-04-01', '2027-07-01', '2027-10-01', '2027-01-01'])('季節の色（%s）も白文字が読める', (date) => {
    for (const prefecture of ['12', '13', '14']) {
      expect(contrastWithWhite(getRaceBandColor({ motif_color: null, date, prefecture }))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
