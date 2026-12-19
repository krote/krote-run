import type { Locale, Race } from './types';
import { getRaceDescription } from './utils';

export type DetailSectionId =
  | 'overview' | 'course' | 'checkpoints' | 'aid' | 'entry' | 'access' | 'gifts' | 'nearby'
  | 'last-edition' | 'result' | 'gallery' | 'series' | 'weather' | 'gear-stats';

export interface DetailSection {
  id: DetailSectionId;
  /** 見出しに出す番号。コースの下位セクションは「02-a」形式 */
  num: string;
}

interface Options {
  locale: Locale;
  hasOtherEditions: boolean;
  hasGearStats: boolean;
}

/** コースの枝番として扱うセクション */
const COURSE_CHILDREN: DetailSectionId[] = ['checkpoints', 'aid'];

/** 大会詳細ページに表示するセクションを、表示順と番号つきで返す。内容がないものは含めない */
export function getDetailSections(race: Race, { locale, hasOtherEditions, hasGearStats }: Options): DetailSection[] {
  const { course_info: course } = race;
  const hasCheckpoints = race.checkpoints.length > 0;
  const hasAid = race.aid_stations.length > 0;
  const hasCourse =
    race.categories.length > 1 ||
    !!race.course_gpx_file ||
    race.categories.some((c) => c.course_gpx_file) ||
    course.certification.length > 0 ||
    !!(locale === 'ja' ? course.notes_ja : course.notes_en) ||
    hasCheckpoints ||
    hasAid;

  const candidates: [DetailSectionId, boolean][] = [
    ['overview', race.categories.length > 0 || race.tags.length > 0 || !!(getRaceDescription(race, locale) || race.description_ja)],
    ['course', hasCourse],
    ['checkpoints', hasCheckpoints],
    ['aid', hasAid],
    ['entry', true],
    ['access', race.access_points.length > 0],
    ['gifts', race.participation_gifts.length > 0 || race.completion_gifts.length > 0],
    ['nearby', race.nearby_spots.length > 0],
    ['last-edition', race.result !== null],
    ['result', race.time_buckets.length > 0],
    ['gallery', race.gallery.length > 0 || race.voices.length > 0],
    ['series', hasOtherEditions],
    ['weather', race.weather_history.length > 0],
    ['gear-stats', hasGearStats],
  ];

  let major = 0;
  let child = 0;
  return candidates.filter(([, visible]) => visible).map(([id]) => {
    if (!COURSE_CHILDREN.includes(id)) major += 1;
    const num = String(major).padStart(2, '0');
    return { id, num: COURSE_CHILDREN.includes(id) ? `${num}-${'ab'[child++]}` : num };
  });
}
