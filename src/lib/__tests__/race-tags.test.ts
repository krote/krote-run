import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { getTagLabel, rankTags, pickVisibleTags } from '../race-tags';

const RACES_DIR = join(process.cwd(), 'src/data/races');

function allDataTags(): string[] {
  const tags = new Set<string>();
  for (const file of readdirSync(RACES_DIR).filter((f) => f.endsWith('.json'))) {
    const race = JSON.parse(readFileSync(join(RACES_DIR, file), 'utf-8'));
    for (const tag of race.tags ?? []) tags.add(tag);
  }
  return [...tags];
}

describe('getTagLabel', () => {
  it('日本語ではタグをそのまま返す', () => {
    expect(getTagLabel('景色が良い', 'ja')).toBe('景色が良い');
  });

  it('英語では訳語を返す', () => {
    expect(getTagLabel('景色が良い', 'en')).toBe('Scenic');
  });

  it('訳語のないタグは元の表記を返す', () => {
    expect(getTagLabel('未登録のタグ', 'en')).toBe('未登録のタグ');
    expect(getTagLabel('constructor', 'en')).toBe('constructor');
  });

  it('大会データの全タグに英語の訳語がある', () => {
    const missing = allDataTags().filter((tag) => /[^\x20-\x7e]/.test(getTagLabel(tag, 'en')));
    expect(missing).toEqual([]);
  });
});

describe('rankTags', () => {
  it('大会数の多い順、同数なら文字順に並べる', () => {
    const races = [{ tags: ['b', 'c'] }, { tags: ['c', 'a'] }, { tags: ['c'] }];
    expect(rankTags(races)).toEqual(['c', 'a', 'b']);
  });
});

describe('pickVisibleTags', () => {
  const tags = ['t1', 't2', 't3', 't4'];

  it('上位だけを返す', () => {
    expect(pickVisibleTags(tags, [], 2)).toEqual(['t1', 't2']);
  });

  it('選択中のタグは上位になくても、一覧になくても含める', () => {
    expect(pickVisibleTags(tags, ['t4', 'x'], 2)).toEqual(['t1', 't2', 't4', 'x']);
  });
});
