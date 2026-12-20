// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CourseMap from '../CourseMap';
import type { CourseProfile } from '../../../lib/types';

let locale = 'ja';
vi.mock('next-intl', () => ({ useLocale: () => locale }));
// 地図の描画は対象外。読み込みを終わらせず、ボタンだけを確かめる
vi.mock('leaflet', () => new Promise(() => {}));

const profile = { points: [] } as unknown as CourseProfile;
const user = userEvent.setup({ delay: null });

describe('CourseMap - 拡大ボタン', () => {
  it('日本語版', async () => {
    locale = 'ja';
    render(<CourseMap courseProfile={profile} />);
    await user.click(screen.getByRole('button', { name: '拡大' }));
    expect(screen.getByRole('button', { name: '縮小' })).toBeInTheDocument();
  });

  it('英語版では英語で表示する', async () => {
    locale = 'en';
    render(<CourseMap courseProfile={profile} />);
    await user.click(screen.getByRole('button', { name: 'Expand' }));
    expect(screen.getByRole('button', { name: 'Collapse' })).toBeInTheDocument();
  });
});
