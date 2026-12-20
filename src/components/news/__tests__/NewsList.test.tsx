// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import NewsList from '../NewsList';
import type { Announcement } from '../../../lib/types';

vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

const make = (n: number): Announcement => ({
  slug: `news-${n}`, date: `2026-12-0${n}`, title_ja: `お知らせ${n}`, title_en: `News ${n}`,
  body_ja: `本文${n}`, body_en: `Body ${n}`,
  link_href: '/races', link_label_ja: '大会一覧を見る', link_label_en: 'View races',
});

describe('NewsList', () => {
  it('最新の1件だけ本文を開き、残りは見出しだけを見せる', () => {
    const { container } = render(<NewsList announcements={[make(3), make(2), make(1)]} locale="ja" />);
    expect([...container.querySelectorAll('details')].map((d) => d.open)).toEqual([true, false, false]);
    for (const n of [1, 2, 3]) expect(screen.getByRole('heading', { name: `お知らせ${n}` })).toBeInTheDocument();
  });

  it('閉じたお知らせの本文もHTMLに含める（検索エンジンとページ内検索のため）', () => {
    render(<NewsList announcements={[make(2), make(1)]} locale="ja" />);
    expect(screen.getByText('本文1')).toBeInTheDocument();
  });

  it('英語では英語の見出し・本文・リンク名を表示する', () => {
    render(<NewsList announcements={[make(1)]} locale="en" />);
    expect(screen.getByRole('heading', { name: 'News 1' })).toBeInTheDocument();
    expect(screen.getByText('Body 1')).toBeInTheDocument();
    expect(screen.getByText(/View races/)).toBeInTheDocument();
  });
});
