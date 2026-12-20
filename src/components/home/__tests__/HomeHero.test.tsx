// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomeHero from '../HomeHero';
import WhySection from '../WhySection';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

/** 狭い幅で列を固定すると画面から横にはみ出すため、列数は inline style ではなくブレークポイント付きのクラスで決める */
function expectNoFixedColumns(container: HTMLElement) {
  const fixed = [...container.querySelectorAll<HTMLElement>('*')].filter((e) => /fr|auto/.test(e.style.gridTemplateColumns));
  expect(fixed.map((e) => e.style.gridTemplateColumns)).toEqual([]);
}

describe('HomeHero', () => {
  it('統計の数値と項目名を表示する', () => {
    render(<HomeHero raceCount={1218} openEntryCount={37} />);
    expect(screen.getByText('1,218')).toBeInTheDocument();
    expect(screen.getByText('37')).toBeInTheDocument();
    expect(screen.getByText('racesLabel')).toBeInTheDocument();
  });

  it('狭い幅では1列、広い幅で3列になる', () => {
    const { container } = render(<HomeHero raceCount={1} openEntryCount={1} />);
    expectNoFixedColumns(container);
    expect(screen.getByTestId('hero-grid')).toHaveClass('grid-cols-1', 'lg:grid-cols-[1fr_auto_1fr]');
  });
});

describe('WhySection', () => {
  it('狭い幅では1列になる', () => {
    const { container } = render(<WhySection />);
    expectNoFixedColumns(container);
    expect(screen.getByTestId('why-grid')).toHaveClass('grid-cols-1', 'lg:grid-cols-[auto_1fr]');
  });
});
