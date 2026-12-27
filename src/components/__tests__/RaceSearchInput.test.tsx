// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import RaceSearchInput from '../races/RaceSearchInput';

const DELAY = 200;

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function setup(value = '') {
  const onSearch = vi.fn();
  const view = render(<RaceSearchInput value={value} placeholder="検索" onSearch={onSearch} />);
  const input = screen.getByPlaceholderText('検索');
  const type = (text: string) => fireEvent.change(input, { target: { value: text } });
  const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  return { onSearch, input, type, wait, ...view };
}

describe('RaceSearchInput - 直接入力', () => {
  it('入力は即座に表示し、打ち終わってから1回だけ検索する', () => {
    const { onSearch, input, type, wait } = setup();
    type('m');
    wait(DELAY - 1);
    type('ma');
    expect(input).toHaveValue('ma');
    wait(DELAY - 1);
    expect(onSearch).not.toHaveBeenCalled();
    wait(1);
    expect(onSearch.mock.calls).toEqual([['ma']]);
  });

  it('Enter と、欄から離れたときは待たずに検索する', () => {
    const { onSearch, input, type, wait } = setup();
    type('a');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSearch).toHaveBeenLastCalledWith('a');
    type('ab');
    fireEvent.blur(input);
    expect(onSearch).toHaveBeenLastCalledWith('ab');
    wait(DELAY);
    expect(onSearch).toHaveBeenCalledTimes(2);
  });

  it('検索語が変わっていなければ検索しない', () => {
    const { onSearch, input, type, wait } = setup('東京');
    type('東京マ');
    type('東京');
    wait(DELAY);
    fireEvent.blur(input);
    expect(onSearch).not.toHaveBeenCalled();
  });
});

describe('RaceSearchInput - 日本語入力', () => {
  it('変換中は検索せず、確定した時点で検索する', () => {
    const { onSearch, input, type, wait } = setup();
    fireEvent.compositionStart(input);
    for (const text of ['ｔ', 'と', 'とうｋ', 'とうきょう', '東京']) {
      type(text);
      expect(input).toHaveValue(text);
      wait(DELAY * 2);
    }
    // 変換の確定に使う Enter では検索しない
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    expect(onSearch).not.toHaveBeenCalled();
    fireEvent.compositionEnd(input);
    expect(onSearch.mock.calls).toEqual([['東京']]);
  });

  it('変換を始めると、直前の入力の待ち時間中の検索も止める', () => {
    const { onSearch, input, type, wait } = setup();
    type('2');
    fireEvent.compositionStart(input);
    type('2と');
    wait(DELAY);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('英字だけなら変換中の扱いでも検索する（Androidは英語でも変換中になる）', () => {
    const { onSearch, input, type, wait } = setup();
    fireEvent.compositionStart(input);
    type('tokyo');
    wait(DELAY);
    expect(onSearch.mock.calls).toEqual([['tokyo']]);
  });
});

describe('RaceSearchInput - 外からの変更', () => {
  it('クリアなどで検索語が変わると表示も合わせる', () => {
    const { input, rerender } = setup('東京');
    expect(input).toHaveValue('東京');
    rerender(<RaceSearchInput value="" placeholder="検索" onSearch={vi.fn()} />);
    expect(input).toHaveValue('');
  });

  it('待ち時間中に親が更新されても、最新の onSearch を呼ぶ', () => {
    const { onSearch, type, wait, rerender } = setup();
    type('a');
    const latest = vi.fn();
    rerender(<RaceSearchInput value="" placeholder="検索" onSearch={latest} />);
    wait(DELAY);
    expect(onSearch).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledWith('a');
  });

  it('画面を離れた後は検索しない', () => {
    const { onSearch, type, wait, unmount } = setup();
    type('a');
    unmount();
    wait(DELAY);
    expect(onSearch).not.toHaveBeenCalled();
  });
});
