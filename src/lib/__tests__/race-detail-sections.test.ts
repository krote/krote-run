import { describe, it, expect } from 'vitest';
import { getDetailSections } from '../race-detail-sections';
import { makeRace, makeCategory, makeAccessPoint, makeParticipationGift, makeTimeBucket, makeGallery } from './fixtures';

const NONE = { locale: 'ja' as const, hasOtherEditions: false, hasGearStats: false };
const nums = (...args: Parameters<typeof getDetailSections>) =>
  getDetailSections(...args).map((s) => `${s.num} ${s.id}`);

describe('getDetailSections', () => {
  it('表示するセクションだけで連番を振る', () => {
    const race = makeRace({
      categories: [makeCategory({ id: 1 }), makeCategory({ id: 2 })],
      participation_gifts: [makeParticipationGift()],
      gallery: [makeGallery()],
    });
    expect(nums(race, { ...NONE, hasOtherEditions: true, hasGearStats: true })).toEqual([
      '01 overview', '02 course', '03 entry', '04 gifts', '05 gallery', '06 series', '07 gear-stats',
    ]);
  });

  it('関門・エイドはコースの枝番にし、欠けても a から振る', () => {
    const aid = { aid_stations: [{}] as never };
    const checkpoints = { checkpoints: [{}] as never };
    expect(nums(makeRace({ ...aid, ...checkpoints }), NONE)).toEqual([
      '01 overview', '02 course', '02-a checkpoints', '02-b aid', '03 entry',
    ]);
    expect(nums(makeRace(aid), NONE)).toContain('02-a aid');
  });

  it('前回の様子とリザルトの番号は重複しない', () => {
    const race = makeRace({ result: {} as never, time_buckets: [makeTimeBucket()], access_points: [makeAccessPoint()] });
    const numbers = getDetailSections(race, NONE).map((s) => s.num);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it('コースに出す内容がなければ見出しごと省く', () => {
    expect(nums(makeRace({ categories: [makeCategory()] }), NONE)).toEqual(['01 overview', '02 entry']);
  });

  it('コースの注記は表示言語にある場合だけ内容ありとみなす', () => {
    const base = makeRace();
    const race = makeRace({ course_info: { ...base.course_info, notes_ja: '注意', notes_en: null } });
    expect(nums(race, NONE)).toContain('02 course');
    expect(nums(race, { ...NONE, locale: 'en' })).not.toContain('02 course');
  });

  it('概要に出す内容が何もなければ概要を省く', () => {
    expect(nums(makeRace({ description_ja: '', description_en: '' }), NONE)).toEqual(['01 entry']);
  });

  it('他年度・装備データがなければ該当セクションを出さない', () => {
    const ids = getDetailSections(makeRace(), NONE).map((s) => s.id);
    expect(ids).not.toContain('series');
    expect(ids).not.toContain('gear-stats');
  });
});
