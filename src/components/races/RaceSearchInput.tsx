'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface RaceSearchInputProps {
  /** 絞り込みに使われている検索語 */
  value: string;
  placeholder: string;
  onSearch: (text: string) => void;
}

/** 打ち終わったとみなすまでの待ち時間 */
const SEARCH_DELAY_MS = 200;

const ASCII_ONLY = /^[\x20-\x7e]*$/;

/**
 * 入力中の文字をそのまま検索語にすると、「とうｋ」のような変換途中の文字で0件になり、
 * 1文字ごとに一覧が消えたり現れたりする。表示だけを先に更新し、検索は入力が落ち着いてから行う。
 */
export default function RaceSearchInput({ value, placeholder, onSearch }: RaceSearchInputProps) {
  const [draft, setDraft] = useState(value);
  const [syncedValue, setSyncedValue] = useState(value);
  // クリアなど、欄の外で検索語が変わったら表示を合わせる
  if (value !== syncedValue) {
    setSyncedValue(value);
    setDraft(value);
  }

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const composing = useRef(false);
  // 待っている間にほかの条件が変わっても、古い条件で上書きしないよう最新の props を参照する
  const latest = useRef({ value, onSearch });
  useLayoutEffect(() => {
    latest.current = { value, onSearch };
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string) {
    clearTimeout(timer.current);
    if (text !== latest.current.value) latest.current.onSearch(text);
  }

  function handleChange(text: string) {
    setDraft(text);
    clearTimeout(timer.current);
    // Android のキーボードは英語でも変換中の扱いになるため、英字だけなら確定を待たない
    if (composing.current && !ASCII_ONLY.test(text)) return;
    timer.current = setTimeout(() => search(text), SEARCH_DELAY_MS);
  }

  return (
    <input
      type="text"
      placeholder={placeholder}
      value={draft}
      onChange={(e) => handleChange(e.target.value)}
      onCompositionStart={() => {
        composing.current = true;
        clearTimeout(timer.current);
      }}
      onCompositionEnd={(e) => {
        composing.current = false;
        search(e.currentTarget.value);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) search(e.currentTarget.value);
      }}
      onBlur={(e) => search(e.currentTarget.value)}
      className="w-full px-3 py-2 text-sm rounded-[3px] focus:outline-none focus:ring-2"
      style={{
        background: 'white',
        border: '1px solid var(--color-border)',
        color: 'var(--color-ink)',
      }}
    />
  );
}
