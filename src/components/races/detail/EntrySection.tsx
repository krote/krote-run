import type { Race, Locale } from '@/lib/types';
import { formatDate, formatCurrency } from '@/lib/utils';

interface EntrySectionProps {
  race: Race;
  locale: Locale;
  today: string;
}

/** 締切日前に受付を終えた期間（closed_early）に付ける表示 */
function ClosedEarlyBadge({ locale }: { locale: Locale }) {
  return (
    <span
      data-testid="entry-period-closed-early"
      className="inline-block ml-2 px-1.5 py-[1px] text-xs font-semibold rounded-[2px] whitespace-nowrap align-middle"
      style={{ background: 'var(--color-paper-warm)', border: '1px solid var(--color-border)', color: 'var(--color-shu-deep)' }}
    >
      {locale === 'ja' ? '受付終了（締切前に終了）' : 'Closed early'}
    </span>
  );
}

export default function EntrySection({ race, locale, today }: EntrySectionProps) {
  const isPast = race.date < today;

  const receptionLabel = (type: typeof race.reception_type) => {
    const map: Record<typeof type, { ja: string; en: string }> = {
      pre_day:  { ja: '前日受付', en: 'Day-before' },
      race_day: { ja: '当日受付', en: 'Race day' },
      both:     { ja: '前日・当日受付', en: 'Day-before & Race day' },
      pre_mail: { ja: '郵送受付', en: 'Mail-in' },
      none:     { ja: 'なし', en: 'None' },
      unknown:  { ja: '未定', en: 'TBD' },
    };
    return map[type] ?? { ja: type, en: type };
  };

  return (
    <div>
      {/* 受付終了メッセージ */}
      {race.entry_closed && (
        <p
          data-testid="entry-closed-msg"
          className="text-sm mb-4 px-3 py-2.5 rounded-[3px] leading-relaxed"
          style={{ background: 'var(--color-paper-warm)', border: '1px solid var(--color-border)', color: 'var(--color-shu-deep)' }}
        >
          {locale === 'ja'
            ? '定員に達したため受付を終了しました。最新情報は公式サイトをご確認ください。'
            : 'Registration has closed as the event has reached capacity. Please check the official site for the latest information.'}
        </p>
      )}

      {/* エントリー期間 */}
      {race.entry_periods.length > 0 ? (
        <div className="mb-4">
          {race.entry_periods.length === 1 ? (
            <div className="flex flex-wrap gap-6">
              <div>
                <p className="text-xs mb-1" style={{ color: 'var(--color-mid)' }}>
                  {locale === 'ja' ? '受付期間' : 'Period'}
                </p>
                <p className="font-medium">
                  {formatDate(race.entry_periods[0].start_date, locale)}
                  {' — '}
                  {race.entry_periods[0].end_date ? formatDate(race.entry_periods[0].end_date, locale) : '—'}
                  {race.entry_periods[0].closed_early && <ClosedEarlyBadge locale={locale} />}
                </p>
              </div>
              {race.entry_periods[0].entry_fee && (
                <div>
                  <p className="text-xs mb-1" style={{ color: 'var(--color-mid)' }}>
                    {locale === 'ja' ? '参加費' : 'Fee'}
                  </p>
                  <p className="font-medium">{formatCurrency(race.entry_periods[0].entry_fee)}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                    <th className="text-left pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '種別' : 'Type'}
                    </th>
                    <th className="text-left pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '受付期間' : 'Period'}
                    </th>
                    <th className="text-right pb-2.5 font-semibold" style={{ color: 'var(--color-mid)' }}>
                      {locale === 'ja' ? '参加費' : 'Fee'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {race.entry_periods.map((ep) => (
                    <tr key={ep.id} style={{ borderBottom: '1px solid var(--color-border)' }} className="last:border-0">
                      <td className="py-2.5 font-medium">
                        {locale === 'ja' ? ep.label_ja : ep.label_en}
                      </td>
                      <td className="py-2.5">
                        {formatDate(ep.start_date, locale)} — {ep.end_date ? formatDate(ep.end_date, locale) : '—'}
                        {ep.closed_early && <ClosedEarlyBadge locale={locale} />}
                      </td>
                      <td className="py-2.5 text-right">
                        {ep.entry_fee
                          ? formatCurrency(ep.entry_fee)
                          : (!race.entry_fee_by_category && race.entry_fee)
                            ? formatCurrency(race.entry_fee)
                            : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-6 mb-4">
          <div>
            <p className="text-xs mb-1" style={{ color: 'var(--color-mid)' }}>
              {locale === 'ja' ? '受付期間' : 'Period'}
            </p>
            <p className="font-medium">
              {race.entry_start_date
                ? `${formatDate(race.entry_start_date, locale)} — ${race.entry_end_date ? formatDate(race.entry_end_date, locale) : '—'}`
                : (!isPast
                  ? (locale === 'ja' ? '未発表' : 'TBA')
                  : '—')}
            </p>
          </div>
          {!race.entry_fee_by_category && race.entry_fee && (
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--color-mid)' }}>
                {locale === 'ja' ? '参加費' : 'Fee'}
              </p>
              <p className="font-medium">{formatCurrency(race.entry_fee)}</p>
            </div>
          )}
        </div>
      )}

      {/* 定員 */}
      {race.entry_capacity > 0 && (
        <div className="mb-4">
          <p className="text-xs mb-1" style={{ color: 'var(--color-mid)' }}>
            {locale === 'ja' ? '定員' : 'Capacity'}
          </p>
          <p className="font-medium">
            {race.entry_capacity.toLocaleString()}
            {locale === 'ja' ? '人' : ' runners'}
          </p>
        </div>
      )}

      {/* 受付方法 */}
      {race.reception_type !== 'none' && (
        <div className="mb-4">
          <p className="text-xs mb-1" style={{ color: 'var(--color-mid)' }}>
            {locale === 'ja' ? '受付方法' : 'Check-in'}
          </p>
          <p className="font-medium">
            {locale === 'ja' ? receptionLabel(race.reception_type).ja : receptionLabel(race.reception_type).en}
          </p>
          {(locale === 'ja' ? race.reception_note_ja : race.reception_note_en) && (
            <p className="text-sm mt-1" style={{ color: 'var(--color-ink2)' }}>
              {locale === 'ja' ? race.reception_note_ja : race.reception_note_en}
            </p>
          )}
        </div>
      )}

      {/* エントリーリンク */}
      {race.entry_links.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {race.entry_links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-5 py-2 text-sm font-semibold rounded-[3px] transition-colors no-underline"
              style={{ background: 'var(--color-primary)', color: 'white' }}
            >
              {link.site_name} ↗
            </a>
          ))}
        </div>
      )}

      {/* 公式サイト */}
      {race.official_url && (
        <a
          href={race.official_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block mt-4 px-5 py-2 text-sm font-semibold rounded-[3px] transition-colors no-underline"
          style={{ background: 'var(--color-cream)', color: 'var(--color-ink)', border: '1px solid var(--color-border)' }}
        >
          {locale === 'ja' ? '公式サイト' : 'Official Site'} ↗
        </a>
      )}
    </div>
  );
}
