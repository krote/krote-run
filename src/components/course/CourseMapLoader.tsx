'use client';

import dynamic from 'next/dynamic';
import { useLocale } from 'next-intl';
import type { CourseProfile } from '@/lib/types';

function MapLoading() {
  const isJa = useLocale() === 'ja';
  return (
    <div className="h-64 bg-gray-100 rounded-lg animate-pulse flex items-center justify-center text-gray-400">
      {isJa ? '地図を読み込み中...' : 'Loading map...'}
    </div>
  );
}

const CourseMapDynamic = dynamic(() => import('./CourseMap'), {
  ssr: false,
  loading: () => <MapLoading />,
});

export default function CourseMapLoader({ courseProfile }: { courseProfile: CourseProfile }) {
  return <CourseMapDynamic courseProfile={courseProfile} />;
}
