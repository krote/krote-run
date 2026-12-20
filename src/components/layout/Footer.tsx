import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { linkPrefetch } from '@/lib/nav-prefetch';

export default function Footer() {
  const t = useTranslations('home.footer');
  const tNav = useTranslations('nav');
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0f0e0c] pt-11 pb-7 px-5 sm:px-10">
      <div className="max-w-[1120px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-10 lg:gap-16">

          {/* Brand */}
          <div>
            <div className="font-serif text-[1.1rem] text-white mb-3">
              HASHIRU <span className="text-[var(--color-asagi)]">JAPAN</span>
            </div>
            <p className="text-[0.78rem] text-[#a3a3a3] leading-7 [text-wrap:balance] [word-break:auto-phrase]">{t('tagline')}</p>
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-9">
            <div>
              <h4 className="text-[0.68rem] font-semibold tracking-[0.14em] uppercase text-[#8f8f8f] mb-4">
                {t('findRace')}
              </h4>
              <ul className="space-y-[9px]">
                <li><Link href="/races" prefetch={linkPrefetch('/races')} className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{tNav('races')}</Link></li>
                <li><Link href="/calendar" prefetch={linkPrefetch('/calendar')} className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{tNav('calendar')}</Link></li>
                <li><Link href="/races" prefetch={linkPrefetch('/races')} className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('byRegion')}</Link></li>
                <li><Link href="/races" prefetch={linkPrefetch('/races')} className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('byDistance')}</Link></li>
                <li><Link href="/races" prefetch={linkPrefetch('/races')} className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('bySeason')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-[0.68rem] font-semibold tracking-[0.14em] uppercase text-[#8f8f8f] mb-4">
                {t('info')}
              </h4>
              <ul className="space-y-[9px]">
                <li><Link href="/news" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('news')}</Link></li>
                <li><Link href="/guide" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('guide')}</Link></li>
                <li><Link href="/about" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('about')}</Link></li>
                <li><Link href="/mypage" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{tNav('mypage')}</Link></li>
                <li><Link href="/contact" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{tNav('contact')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-[0.68rem] font-semibold tracking-[0.14em] uppercase text-[#8f8f8f] mb-4">
                {t('policy')}
              </h4>
              <ul className="space-y-[9px]">
                <li><Link href="/privacy" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('privacy')}</Link></li>
                <li><Link href="/terms" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('terms')}</Link></li>
                <li><Link href="/cookie-policy" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('cookiePolicy')}</Link></li>
                <li><Link href="/sitemap" className="text-[0.8rem] text-[#aaa] hover:text-white no-underline transition-colors">{t('sitemap')}</Link></li>
              </ul>
            </div>
          </div>
        </div>

        {process.env.AMAZON_PARTNER_TAG && (
          <p className="mt-6 text-[0.68rem] text-[#8f8f8f]">
            {t('amazonAssociateDisclosure')}
          </p>
        )}

        <div className="mt-7 pt-[18px] border-t border-[#2d2d2d] flex justify-between text-[0.72rem] text-[#8f8f8f] flex-wrap gap-2">
          <span>© {year} HASHIRU. All rights reserved.</span>
          <span>{t('madeFor')}</span>
        </div>
      </div>
    </footer>
  );
}
