import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import { getUpcomingRaces, getOpenEntryRaces, getSoonOpeningEntryRaces, getTotalRaceCount, getOpenEntryCount } from '@/lib/data';
import { toRaceListItem } from '@/lib/race-list-item';
import HomeHero from '@/components/home/HomeHero';
import HomeSections from '@/components/home/HomeSections';
import WhySection from '@/components/home/WhySection';
import type { Locale } from '@/lib/types';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'common' });
  return { title: t('siteName') };
}

// ─── Page ────────────────────────────────────────────
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [upcomingRaces, openEntryRaces, soonOpeningRaces] = await Promise.all([
    getUpcomingRaces(6),
    getOpenEntryRaces(8),
    getSoonOpeningEntryRaces(6),
  ]);

  const [totalRaces, openEntryCount] = await Promise.all([
    getTotalRaceCount(),
    getOpenEntryCount(),
  ]);

  return (
    <>
      <HomeHero raceCount={totalRaces} openEntryCount={openEntryCount} />
      <HomeSections
        upcoming={upcomingRaces.map((race) => toRaceListItem(race, locale as Locale))}
        openEntry={openEntryRaces.map((race) => toRaceListItem(race, locale as Locale))}
        soonOpening={soonOpeningRaces.map((race) => toRaceListItem(race, locale as Locale))}
        locale={locale as Locale}
      />
      <WhySection />
    </>
  );
}
