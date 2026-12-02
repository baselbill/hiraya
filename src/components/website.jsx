import { useState, useEffect, useRef, Fragment } from 'react';
import { t, fill, useLang, langHref, LANG_LIST, MENU_I18N, ITEM_I18N } from '../i18n.js';
import { Inabel } from './system.jsx';
import { DualGlyph } from './marks.jsx';
import { MENU } from '../menu.js';
import {
  JUST_EAT_URL, UBER_EATS_URL, PHONE_DISPLAY, PHONE_TEL, EMAIL, STREET, POSTAL_CITY,
  MAPS_URL, MAPS_EMBED_URL, INSTAGRAM_URL, FACEBOOK_URL, HOURS_SHORT, HOURS_LONG,
  RENOVATION, RATING_VALUE, RATING_SOURCE,
} from '../config.js';
import { closurePhase, shopDayStatus, resolveNow, formatDayMonth } from '../closure.js';


const useIsMobile = () => {
  const [mobile, setMobile] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth < 768;
  });
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth < 768);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return mobile;
};

const useReveal = (threshold = 0.15) => {
  const ref = useRef(null);
  const [on, setOn] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !!window.__HIRAYA_PRERENDER__;
  });
  useEffect(() => {
    if (on) return;
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setOn(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold, on]);
  return [ref, on];
};


const TAG_DEFS = {
  bestseller: { prefix: '★',  bg: 'var(--ink)',       fg: 'var(--paper)' },
  spicy:      { prefix: '🌶', bg: 'var(--clay-deep)', fg: 'var(--linen)' },
  veg:        { prefix: 'V',  bg: 'var(--moss)',      fg: 'var(--linen)' },
  vegan:      { prefix: 'VG', bg: 'var(--moss)',      fg: 'var(--linen)' },
};

const TagChip = ({ tag, lang, small = false }) => {
  const d = TAG_DEFS[tag];
  if (!d) return null;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      background: d.bg, color: d.fg, padding: small ? '3px 8px' : '4px 10px',
      borderRadius: 999, fontFamily: 'var(--f-mono)', fontSize: small ? 9 : 10,
      letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 500,
    }}>
      <span>{d.prefix}</span>
      <span>{t(lang, 'tag.' + tag)}</span>
    </span>
  );
};

const Rich = ({ html, color = 'var(--clay)', as: As = 'span', style = {}, className = '' }) => (
  <As
    className={('rich ' + className).trim()}
    style={{ ['--rich-color']: color, ...style }}
    dangerouslySetInnerHTML={{ __html: html }}
  />
);

const FoodPlaceholder = ({ label = 'food photo', shape = 'square', size, ratio = '1/1', cornerNote }) => {
  const stripeId = 'fp-' + label.replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 12);
  const radius = shape === 'circle' ? '50%' : 14;
  return (
    <div style={{
      width: size || '100%', aspectRatio: shape === 'circle' ? '1/1' : ratio,
      borderRadius: radius, overflow: 'hidden', position: 'relative',
      background: 'var(--paper-soft)', border: '1px dashed rgba(26,20,16,0.22)',
    }}>
      <svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <pattern id={stripeId} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="10" height="10" fill="var(--paper-soft)" />
            <rect width="4" height="10" fill="var(--bone)" />
          </pattern>
        </defs>
        <rect width="100" height="100" fill={`url(#${stripeId})`} />
      </svg>
      <div style={{
        position: 'absolute', inset: 0, display: 'flex',
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        gap: 6, padding: 12, textAlign: 'center', color: 'var(--ink-mute)',
      }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.7">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="9" cy="11" r="1.6" />
          <path d="M21 17 L15 11 L8 18" />
        </svg>
        <div className="mono" style={{ fontSize: 9 }}>{label}</div>
      </div>
      {cornerNote && (
        <div className="mono" style={{
          position: 'absolute', top: 8, left: 8, fontSize: 8,
          background: 'var(--ink)', color: 'var(--paper)', padding: '3px 6px', borderRadius: 4,
        }}>{cornerNote}</div>
      )}
    </div>
  );
};

// ── Splash Intro ──
const SplashIntro = ({ onDone }) => {
  const [fading, setFading] = useState(false);
  const dismiss = () => { setFading(true); setTimeout(onDone, 600); };
  useEffect(() => {
    const t1 = setTimeout(() => setFading(true), 1500);
    const t2 = setTimeout(onDone, 2100);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);
  return (
    <div
      onClick={dismiss}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'var(--ink)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.6s ease',
        pointerEvents: fading ? 'none' : 'all',
        cursor: 'pointer',
      }}
    >
      <div style={{ textAlign: 'center', animation: 'splashFadeIn 0.8s ease both' }}>
        <DualGlyph size={56} color="var(--ember)" />
        <div style={{
          fontFamily: 'var(--f-display)',
          fontSize: 'clamp(64px, 10vw, 120px)',
          lineHeight: 0.9, color: 'var(--paper)', marginTop: 20,
        }}>
          Hira<span style={{ fontStyle: 'italic', color: 'var(--ember)' }}>ya</span>
        </div>
        <div className="mono" style={{
          color: 'rgba(244,234,214,0.45)', marginTop: 14,
          letterSpacing: '0.2em', fontSize: 11,
        }}>
          FUSION SUSHI & POKE · BINNINGEN
        </div>
      </div>
    </div>
  );
};

// ── Marquee Strip ──
const MARQUEE_ITEMS = [
  'FUSION SUSHI', 'POKE BOWLS', 'BINNINGEN', 'CHEF GHER',
  'HAND-ROLLED DAILY', 'FILIPINO × JAPANESE', 'THE HIRAYA BOWL', 'SINCE 2025',
];
const MarqueeStrip = () => {
  const text = MARQUEE_ITEMS.join('  ·  ') + '  ·  ';
  return (
    <div style={{ overflow: 'hidden', background: 'var(--clay)', padding: '10px 0' }}>
      <div style={{ display: 'flex', whiteSpace: 'nowrap', animation: 'marquee 32s linear infinite' }}>
        <span style={{ fontFamily: 'var(--f-mono)', fontSize: 11, letterSpacing: '0.12em', color: '#fff', flexShrink: 0 }}>{text}</span>
        <span style={{ fontFamily: 'var(--f-mono)', fontSize: 11, letterSpacing: '0.12em', color: '#fff', flexShrink: 0 }}>{text}</span>
      </div>
    </div>
  );
};

const Wordmark = ({ size = 28, withGlyph = true, ink = 'var(--ink)', accent = 'var(--clay)', tagline = 'fusion sushi & poke' }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
    {withGlyph && <DualGlyph size={size * 1.0} color={accent} />}
    <div>
      <div style={{ fontFamily: 'var(--f-display)', fontSize: size * 1.6, lineHeight: 0.95, color: ink }}>
        Hira<span style={{ fontStyle: 'italic', color: accent }}>ya</span>
      </div>
      {tagline && (
        <div className="mono" style={{ color: 'var(--clay-ink)', fontSize: size * 0.32, marginTop: 2 }}>
          {tagline}
        </div>
      )}
    </div>
  </div>
);

const InabelHairline = ({ height = 6 }) => (
  <div style={{ display: 'flex', height, width: '100%' }}>
    {['#b03a22', '#221912', '#d99425', '#efe2c7', '#b03a22', '#221912'].map((c, i) => (
      <div key={i} style={{ flex: i === 3 ? 4 : 1, background: c }} />
    ))}
  </div>
);

const LangPills = ({ lang, onLang, tone = 'light' }) => {
  const dark = tone === 'dark';
  const baseFg = dark ? 'rgba(244,234,214,0.55)' : 'var(--ink-mute)';
  const activeFg = dark ? 'var(--paper)' : 'var(--ink)';
  const activeBg = dark ? 'rgba(244,234,214,0.14)' : 'rgba(26,20,16,0.07)';
  return (
    <div role="group" aria-label="Language" style={{
      display: 'inline-flex', alignItems: 'center', gap: 2,
      fontFamily: 'var(--f-mono)', fontSize: 11, letterSpacing: '0.08em',
    }}>
      {LANG_LIST.map((l, i) => (
        <Fragment key={l.code}>
          {i > 0 && <span aria-hidden style={{ color: baseFg, opacity: 0.4 }}>·</span>}
          <a
            href={langHref(l.code)}
            hrefLang={l.code}
            aria-current={lang === l.code ? 'page' : undefined}
            title={l.long}
            onClick={() => {
              try { localStorage.setItem('hiraya-lang', l.code); } catch (e) {}
              if (onLang) onLang(l.code);
            }}
            style={{
              background: lang === l.code ? activeBg : 'transparent',
              color: lang === l.code ? activeFg : baseFg,
              border: 'none', cursor: 'pointer',
              padding: '4px 7px', borderRadius: 6,
              fontFamily: 'inherit', fontSize: 'inherit', letterSpacing: 'inherit',
              fontWeight: lang === l.code ? 600 : 400,
              textTransform: 'uppercase',
              textDecoration: 'none',
            }}>
            {l.label}
          </a>
        </Fragment>
      ))}
    </div>
  );
};

const GOAT = {
  justeat: { 'data-goatcounter-click': 'click-just-eat', 'data-goatcounter-title': 'Just Eat' },
  ubereats: { 'data-goatcounter-click': 'click-uber-eats', 'data-goatcounter-title': 'Uber Eats' },
  phone: { 'data-goatcounter-click': 'click-phone', 'data-goatcounter-title': 'Phone' },
  directions: { 'data-goatcounter-click': 'click-directions', 'data-goatcounter-title': 'Directions' },
};

const ORDER_PROVIDERS = {
  justeat: {
    url: JUST_EAT_URL, badge: 'JE', badgeBg: '#ff8000', badgeFg: '#1a1410',
    labelKey: 'cta.order', labelShortKey: 'cta.orderShort',
  },
  ubereats: {
    url: UBER_EATS_URL, badge: 'UE', badgeBg: '#06c167', badgeFg: '#06120d',
    labelKey: 'cta.orderUber', labelShortKey: 'cta.orderUberShort',
  },
};

const OrderLink = ({ provider = 'justeat', size = 'md', tone = 'solid', lang = 'de' }) => {
  const p = ORDER_PROVIDERS[provider];
  const sizes = {
    sm: { padX: 14, padY: 9,  font: 12, gap: 8,  logoSize: 18 },
    md: { padX: 18, padY: 12, font: 13, gap: 10, logoSize: 20 },
    lg: { padX: 28, padY: 18, font: 16, gap: 12, logoSize: 24 },
  }[size];
  const bg = tone === 'solid' ? 'var(--clay)' : tone === 'invert' ? 'var(--linen)' : 'transparent';
  const fg = tone === 'solid' ? '#fff' : 'var(--ink)';
  const br = tone === 'outline' ? '1.5px solid var(--ink)' : 'none';
  const label = size === 'sm' ? t(lang, p.labelShortKey) : t(lang, p.labelKey);
  return (
    <a href={p.url} {...GOAT[provider]} target="_blank" rel="noopener noreferrer" style={{
      background: bg, color: fg, border: br,
      padding: `${sizes.padY}px ${sizes.padX}px`, borderRadius: 999,
      fontFamily: 'var(--f-sans)', fontSize: sizes.font, fontWeight: 700,
      letterSpacing: '0.04em', textDecoration: 'none',
      display: 'inline-flex', alignItems: 'center', gap: sizes.gap,
      whiteSpace: 'nowrap',
    }}>
      <span style={{
        width: sizes.logoSize, height: sizes.logoSize, borderRadius: '50%',
        background: p.badgeBg, color: p.badgeFg, fontSize: sizes.logoSize * 0.45,
        fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif', flexShrink: 0,
      }}>{p.badge}</span>
      {label}
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
        <path d="M7 17 L17 7 M9 7 H17 V15" />
      </svg>
    </a>
  );
};

const JustEatLink = (props) => <OrderLink provider="justeat" {...props} />;
const UberEatsLink = (props) => <OrderLink provider="ubereats" {...props} />;

// Site-wide renovation notice. Rendered as the first bar of the sticky header,
// and the splash is skipped while it is up so the notice is the first thing visible.
const ClosureBanner = ({ lang, phase, startLabel }) => {
  const isMobile = useIsMobile();
  const closed = phase === 'closed';
  const tx = (key) => fill(t(lang, key), { start: startLabel });
  const px = isMobile ? '20px' : '56px';
  return (
    <aside
      data-closure={phase}
      aria-label={tx(closed ? 'closure.closed.eyebrow' : 'closure.advance.eyebrow')}
      style={{
        background: closed ? 'var(--clay)' : 'var(--ink)',
        color: closed ? 'var(--linen)' : 'var(--paper)',
        padding: isMobile ? `16px ${px} 18px` : `18px ${px}`,
      }}
    >
      <div style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        alignItems: isMobile ? 'flex-start' : 'center',
        justifyContent: 'space-between',
        gap: isMobile ? 14 : 28,
      }}>
        <div style={{ minWidth: 0, maxWidth: 780 }}>
          <div className="mono" style={{ color: closed ? 'rgba(250,243,226,0.8)' : 'var(--saffron)', fontSize: 10 }}>
            {tx(closed ? 'closure.closed.eyebrow' : 'closure.advance.eyebrow')}
          </div>
          <div style={{
            fontFamily: 'var(--f-display)',
            fontStyle: 'italic',
            fontSize: isMobile ? 28 : 36,
            lineHeight: 1.02,
            marginTop: 4,
          }}>
            {tx(closed ? 'closure.closed.title' : 'closure.advance.title')}
          </div>
          <div style={{
            fontFamily: 'var(--f-sans)',
            fontSize: isMobile ? 14 : 15,
            lineHeight: 1.45,
            marginTop: 8,
            color: closed ? 'rgba(250,243,226,0.92)' : 'rgba(244,234,214,0.82)',
          }}>
            {tx(closed ? 'closure.closed.body' : 'closure.advance.body')}
          </div>
        </div>
        <OrderLinks size={isMobile ? 'sm' : 'md'} tone={closed ? 'invert' : 'solid'} lang={lang} />
      </div>
    </aside>
  );
};

// Renders both Just Eat and Uber Eats CTAs together — use anywhere an order CTA appears.
const OrderLinks = ({ size = 'md', tone = 'solid', lang = 'de' }) => (
  <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: size === 'sm' ? 8 : 12, alignItems: 'center' }}>
    <JustEatLink size={size} tone={tone} lang={lang} />
    <UberEatsLink size={size} tone={tone} lang={lang} />
  </div>
);

// ── Navigation ──
const Nav = ({ lang, onLang, phase, dayStatus, startLabel }) => {
  const isMobile = useIsMobile();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const px = isMobile ? '20px' : '56px';
  const renovating = phase === 'closed';
  const statusKey = renovating ? 'bar.closedRenovation' : dayStatus === 'open' ? 'bar.openToday' : 'bar.closedToday';
  const viaKey = renovating ? 'bar.viaDelivery' : 'bar.viaOrder';
  const links = [
    { id: 'menu',     key: 'nav.menu' },
    { id: 'about',    key: 'nav.about' },
    { id: 'catering', key: 'nav.catering' },
    { id: 'find',     key: 'nav.find' },
  ];
  const closeDrawer = () => setDrawerOpen(false);
  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 100, background: 'var(--paper)' }}>
      {phase !== 'normal' && (
        <>
          <ClosureBanner lang={lang} phase={phase} startLabel={startLabel} />
          <div aria-hidden style={{ height: 3, background: phase === 'closed' ? 'var(--ink)' : 'var(--saffron)' }} />
        </>
      )}
      <div style={{
        background: 'var(--ink)', color: 'var(--paper)', padding: `8px ${px}`,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, gap: 12,
      }}>
        <span
          data-shop-status={renovating ? 'renovation' : dayStatus}
          className="mono"
          style={{ color: 'var(--ember)', flex: 1, minWidth: 0 }}
        >
          {t(lang, statusKey)} · {t(lang, viaKey)}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {!isMobile && (
            <span className="mono" style={{ color: 'rgba(244,234,214,0.6)' }}>
              {`${STREET} · ${POSTAL_CITY} · ${PHONE_DISPLAY}`}
            </span>
          )}
          <LangPills lang={lang} onLang={onLang} tone="dark" />
        </div>
      </div>
      <nav style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: `14px ${px}`, borderBottom: '1px solid rgba(26,20,16,0.08)', gap: 16,
      }}>
        <a href="#top"><Wordmark size={isMobile ? 15 : 18} /></a>
        {!isMobile && (
          <div style={{ display: 'flex', gap: 36, fontFamily: 'var(--f-sans)', fontSize: 14, color: 'var(--ink)', fontWeight: 500 }}>
            {links.map(l => (
              <a key={l.id} href={`#${l.id}`} style={{ color: 'var(--ink)', paddingBottom: 4 }}>
                {t(lang, l.key)}
              </a>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <OrderLinks size="sm" lang={lang} />
          {isMobile && (
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '14px', display: 'flex', flexDirection: 'column', gap: 5 }}
            >
              {[0,1,2].map(i => <span key={i} style={{ display: 'block', width: 22, height: 2, background: 'var(--ink)', borderRadius: 2 }} />)}
            </button>
          )}
        </div>
      </nav>

      {/* Mobile drawer */}
      {isMobile && (
        <>
          <div
            onClick={closeDrawer}
            style={{
              position: 'fixed', inset: 0, zIndex: 200,
              background: 'rgba(26,20,16,0.5)',
              opacity: drawerOpen ? 1 : 0,
              pointerEvents: drawerOpen ? 'all' : 'none',
              transition: 'opacity 0.25s ease',
            }}
          />
          <div style={{
            position: 'fixed', top: 0, right: 0, bottom: 0, zIndex: 201,
            width: 280, background: 'var(--paper)',
            transform: drawerOpen ? 'translateX(0)' : 'translateX(100%)',
            transition: 'transform 0.3s cubic-bezier(0.4,0,0.2,1)',
            display: 'flex', flexDirection: 'column',
            boxShadow: '-8px 0 32px rgba(26,20,16,0.18)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 24px', borderBottom: '1px solid rgba(26,20,16,0.08)' }}>
              <Wordmark size={14} />
              <button onClick={closeDrawer} aria-label="Close menu" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, lineHeight: 1, color: 'var(--ink)', padding: '11px' }}>×</button>
            </div>
            <div style={{ flex: 1, padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {links.map(l => (
                <a
                  key={l.id}
                  href={`#${l.id}`}
                  onClick={closeDrawer}
                  style={{
                    display: 'block', padding: '14px 0',
                    fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 28, lineHeight: 1.1,
                    color: 'var(--ink)', textDecoration: 'none',
                    borderBottom: '1px solid rgba(26,20,16,0.07)',
                  }}
                >
                  {t(lang, l.key)}
                </a>
              ))}
            </div>
            <div style={{ padding: '24px', borderTop: '1px solid rgba(26,20,16,0.08)', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <LangPills lang={lang} onLang={(l) => { onLang(l); closeDrawer(); }} tone="light" />
              <OrderLinks size="md" lang={lang} />
            </div>
          </div>
        </>
      )}
    </header>
  );
};

// ── Hero ──
const Hero = ({ lang }) => {
  const isMobile = useIsMobile();
  const px = isMobile ? '20px' : '56px';
  return (
    <section id="top" style={{
      position: 'relative', padding: `0 ${px}`, background: 'var(--paper)', overflow: 'hidden',
      minHeight: isMobile ? 'auto' : '100vh', display: 'flex', alignItems: 'center',
    }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1.2fr 1fr',
        gap: isMobile ? 36 : 56,
        alignItems: 'center',
        width: '100%',
        paddingTop: isMobile ? 36 : 60,
        paddingBottom: isMobile ? 52 : 80,
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
            <span className="mono" style={{ color: 'var(--clay-ink)' }}>{t(lang, 'hero.eyebrow')}</span>
          </div>
          <h1 style={{
            fontFamily: 'var(--f-display)',
            fontSize: isMobile ? 'clamp(64px, 18vw, 100px)' : 'clamp(72px, 10vw, 168px)',
            lineHeight: 0.82,
            letterSpacing: '-0.02em', margin: 0, color: 'var(--ink)',
          }}>
            {t(lang, 'hero.h1.l1')}<br/>
            <span style={{ fontStyle: 'italic', color: 'var(--clay)' }}>{t(lang, 'hero.h1.l2i')}</span>,<br/>
            {t(lang, 'hero.h1.l3')}
          </h1>
          <div style={{
            fontFamily: 'var(--f-sans)', fontSize: 'clamp(15px, 1.5vw, 21px)', lineHeight: 1.45,
            marginTop: 20, color: 'var(--ink-soft)', maxWidth: 560,
          }}>
            {t(lang, 'hero.subtitle')}
          </div>

          <div style={{ display: 'flex', gap: 14, marginTop: 32, flexWrap: 'wrap', alignItems: 'center' }}>
            <OrderLinks size={isMobile ? 'md' : 'lg'} lang={lang} />
            <a href="#menu" style={{
              fontFamily: 'var(--f-sans)', fontWeight: 600, fontSize: 14,
              background: 'transparent', color: 'var(--ink)',
              padding: isMobile ? '12px 18px' : '18px 22px',
              borderRadius: 999, border: '1.5px solid var(--ink)',
              textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8,
            }}>
              {t(lang, 'cta.viewMenu')}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M6 9 L12 15 L18 9" />
              </svg>
            </a>
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 32, alignItems: 'center', fontFamily: 'var(--f-sans)', fontSize: 13, color: 'var(--ink-mute)', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              <span style={{ color: 'var(--saffron)', fontSize: 16 }}>★★★★★</span> {RATING_VALUE} · {RATING_SOURCE[lang] || RATING_SOURCE.de}
            </span>
            <span>•</span>
            <span>{t(lang, 'hero.delivery')}</span>
            {!isMobile && <><span>•</span><span>{t(lang, 'hero.minOrder')}</span></>}
          </div>
        </div>

        <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <img
            src="/menu/hero-rol.webp"
            alt={t(lang, 'alt.hero')}
            fetchpriority="low"
            style={{
              width: isMobile ? '100%' : 460,
              height: isMobile ? 'auto' : 460,
              borderRadius: '50%',
              objectFit: 'cover',
              objectPosition: 'center',
              display: 'block',
            }}
          />
          {!isMobile && (
            <>
              <div style={{
                position: 'absolute', top: 0, left: -20, padding: '14px 18px',
                background: 'var(--ink)', color: 'var(--paper)', borderRadius: 14,
                transform: 'rotate(-4deg)', boxShadow: '0 14px 30px -10px rgba(0,0,0,0.4)',
                maxWidth: 210,
              }}>
                <div className="mono" style={{ color: 'var(--ember)', fontSize: 9 }}>{t(lang, 'hero.floatFilLabel')}</div>
                <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 22, lineHeight: 1.05, marginTop: 4 }}>
                  ang bunga<br/>ng pangarap
                </div>
                <div className="mono" style={{ color: 'rgba(244,234,214,0.6)', fontSize: 9, marginTop: 4 }}>{t(lang, 'hero.floatFilGloss')}</div>
              </div>
              <div style={{
                position: 'absolute', bottom: 20, right: -10, padding: '14px 18px',
                background: 'var(--clay)', color: 'var(--linen)', borderRadius: 14,
                transform: 'rotate(5deg)', boxShadow: '0 14px 30px -10px rgba(0,0,0,0.4)',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <DualGlyph size={38} color="var(--linen)" />
                <div>
                  <div className="mono" style={{ opacity: 0.85, fontSize: 9 }}>{t(lang, 'hero.floatJpLabel')}</div>
                  <Rich
                    as="div"
                    html={t(lang, 'hero.floatJpLine')}
                    color="var(--linen)"
                    style={{ fontFamily: 'var(--f-display)', fontSize: 22, lineHeight: 1.1, marginTop: 2 }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

// ── Fusion Story ──
const FusionStory = ({ lang }) => {
  const isMobile = useIsMobile();
  const [ref, on] = useReveal();
  const px = isMobile ? '24px' : '56px';
  return (
    <section style={{ background: 'var(--ink)', color: 'var(--paper)' }}>
      <Inabel height={26} variant="slim" seed={801} />
      <div ref={ref} style={{
        padding: `${isMobile ? 72 : 110}px ${px}`, textAlign: 'center',
        opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(32px)',
        transition: 'opacity 0.8s ease, transform 0.8s ease',
      }}>
        <div className="mono" style={{ color: 'var(--ember)' }}>{t(lang, 'fs.eyebrow')}</div>
        <Rich
          as="h2"
          className="section-title"
          html={t(lang, 'fs.title.html')}
          color="var(--saffron)"
          style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontSize: 'clamp(32px, 6vw, 88px)', lineHeight: 0.95, marginTop: 14, maxWidth: 1080, marginLeft: 'auto', marginRight: 'auto' }}
        />
        {isMobile ? (
          <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32 }}>
            <div style={{ textAlign: 'center' }}>
              <div className="mono" style={{ color: 'var(--ember)' }}>{t(lang, 'fs.fil.label')}</div>
              <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 'clamp(24px, 7vw, 40px)', lineHeight: 1.1, marginTop: 10 }}>
                ang bunga<br/>ng pangarap
              </div>
              <Rich as="div" html={t(lang, 'fs.fil.gloss')}
                    style={{ fontFamily: 'var(--f-sans)', fontSize: 15, color: 'rgba(244,234,214,0.7)', marginTop: 10, lineHeight: 1.5 }} />
            </div>
            <DualGlyph size={100} color="var(--clay)" />
            <div style={{ textAlign: 'center' }}>
              <div className="mono" style={{ color: 'var(--ember)' }}>{t(lang, 'fs.jp.label')}</div>
              <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 'clamp(24px, 7vw, 40px)', lineHeight: 1.1, marginTop: 10 }}>
                hiraya<br/>(平屋)
              </div>
              <Rich as="div" html={t(lang, 'fs.jp.gloss')}
                    style={{ fontFamily: 'var(--f-sans)', fontSize: 15, color: 'rgba(244,234,214,0.7)', marginTop: 10, lineHeight: 1.5 }} />
            </div>
          </div>
        ) : (
          <div style={{
            marginTop: 64, display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 48,
            alignItems: 'center', maxWidth: 1100, marginLeft: 'auto', marginRight: 'auto',
          }}>
            <div style={{ textAlign: 'right' }}>
              <div className="mono" style={{ color: 'var(--ember)' }}>{t(lang, 'fs.fil.label')}</div>
              <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 'clamp(28px, 4vw, 56px)', lineHeight: 1.1, marginTop: 12 }}>
                ang bunga<br/>ng pangarap
              </div>
              <Rich as="div" html={t(lang, 'fs.fil.gloss')}
                    style={{ fontFamily: 'var(--f-sans)', fontSize: 17, color: 'rgba(244,234,214,0.7)', marginTop: 14, lineHeight: 1.5 }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 1, height: 40, background: 'rgba(244,234,214,0.3)' }} />
              <DualGlyph size={140} color="var(--clay)" />
              <div style={{ width: 1, height: 40, background: 'rgba(244,234,214,0.3)' }} />
            </div>
            <div style={{ textAlign: 'left' }}>
              <div className="mono" style={{ color: 'var(--ember)' }}>{t(lang, 'fs.jp.label')}</div>
              <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 'clamp(28px, 4vw, 56px)', lineHeight: 1.1, marginTop: 12 }}>
                hiraya<br/>(平屋)
              </div>
              <Rich as="div" html={t(lang, 'fs.jp.gloss')}
                    style={{ fontFamily: 'var(--f-sans)', fontSize: 17, color: 'rgba(244,234,214,0.7)', marginTop: 14, lineHeight: 1.5 }} />
            </div>
          </div>
        )}
        <Rich
          as="div"
          html={t(lang, 'fs.closing.html')}
          color="var(--saffron)"
          style={{ marginTop: 56, maxWidth: 760, marginLeft: 'auto', marginRight: 'auto', fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: isMobile ? 22 : 28, lineHeight: 1.35, color: 'var(--saffron)' }}
        />
      </div>
      <Inabel height={26} variant="slim" seed={802} />
    </section>
  );
};

function dishAlt(name, ingredients) {
  const parts = String(ingredients || '').split('·').map(s => s.trim()).filter(Boolean).slice(0, 4);
  return parts.length ? `${name}: ${parts.join(', ')}` : name;
}

// ── Menu ──
const MenuCard = ({ item, lang, isMobile = false, showImage = true }) => {
  const itemI18n = (ITEM_I18N[item.id] && (ITEM_I18N[item.id][lang] || ITEM_I18N[item.id].de)) || {};
  const displayName = itemI18n.name || item.name;
  const displayIngredients = itemI18n.ingredients || item.ingredients;
  const desc = itemI18n.desc;
  const imgW = isMobile ? 104 : 120;
  return (
    <article style={{
      display: 'grid',
      gridTemplateColumns: `1fr ${imgW}px`,
      gap: isMobile ? 12 : 16,
      background: 'var(--linen)', borderRadius: 12, padding: isMobile ? 14 : 16,
      border: '1px solid rgba(26,20,16,0.06)',
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <h3 style={{ fontFamily: 'var(--f-display)', fontSize: isMobile ? 20 : 24, lineHeight: 1.05, margin: 0, color: 'var(--ink)' }}>
            {displayName}
          </h3>
          {item.cooking && (
            <span style={{
              display: 'inline-flex', alignItems: 'center',
              background: item.cooking === 'R' ? 'rgba(194,73,42,0.1)' : item.cooking === 'F' ? 'rgba(217,148,37,0.15)' : 'rgba(74,114,70,0.1)',
              color: item.cooking === 'R' ? 'var(--clay-ink)' : item.cooking === 'F' ? '#925300' : 'var(--moss)',
              padding: '2px 8px', borderRadius: 999,
              fontFamily: 'var(--f-mono)', fontSize: 10,
              letterSpacing: '0.1em', fontWeight: 600, flexShrink: 0,
            }}>
              {t(lang, 'cooking.' + item.cooking)}
            </span>
          )}
        </div>
        <div style={{ fontFamily: 'var(--f-sans)', fontSize: 12, color: 'var(--ink-soft)', lineHeight: 1.5 }}>
          {displayIngredients}
        </div>
        {desc && (
          <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: isMobile ? 12 : 14, color: 'var(--ink-mute)', lineHeight: 1.4 }}>
            {desc}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 'auto', paddingTop: 8, flexWrap: 'wrap', gap: 6 }}>
          <span style={{ fontFamily: 'var(--f-mono)', fontSize: 13, color: 'var(--clay-ink)', fontWeight: 500, whiteSpace: 'nowrap' }}>
            {item.priceFrom && <span style={{ fontSize: 11 }}>{t(lang, 'menu.from')} </span>}CHF {item.price.toFixed(2)}
          </span>
          {item.tags && item.tags.map(tag => <TagChip key={tag} tag={tag} lang={lang} small />)}
        </div>
      </div>
      <div style={{ alignSelf: 'stretch' }}>
        {showImage && item.img
          ? <img src={item.img} alt={dishAlt(displayName, displayIngredients)} loading="lazy" fetchpriority="low" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 8, display: 'block' }} />
          : showImage ? <FoodPlaceholder label={displayName} ratio="1/1" /> : null}
      </div>
    </article>
  );
};

const Menu = ({ lang, layoutKey = '' }) => {
  const isMobile = useIsMobile();
  const [activeKey, setActiveKey] = useState('starters');
  const [headerH, setHeaderH] = useState(110);
  const [expanded, setExpanded] = useState(() => {
    if (typeof window === 'undefined') return {};
    try {
      const stored = sessionStorage.getItem('menu-expanded');
      if (stored) return JSON.parse(stored);
    } catch {}
    if (window.innerWidth >= 768) {
      return Object.fromEntries(Object.keys(MENU).map(k => [k, true]));
    }
    return {};
  });
  const catNavRef = useRef(null);
  const sectionRefs = useRef({});
  const px = isMobile ? '20px' : '56px';

  const toggleExpand = (key) => setExpanded(prev => {
    const next = { ...prev, [key]: !prev[key] };
    try { sessionStorage.setItem('menu-expanded', JSON.stringify(next)); } catch {}
    return next;
  });

  useEffect(() => {
    const header = document.querySelector('header');
    if (header) setHeaderH(header.offsetHeight);
  }, [isMobile, layoutKey]);

  useEffect(() => {
    const observers = [];
    Object.keys(MENU).forEach(key => {
      const el = sectionRefs.current[key];
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => { if (entry.isIntersecting) setActiveKey(key); },
        { rootMargin: '-20% 0px -65% 0px' }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach(o => o.disconnect());
  }, []);

  const scrollToSection = (e, key) => {
    e.preventDefault();
    const el = sectionRefs.current[key];
    if (!el) return;
    const catNavH = catNavRef.current ? catNavRef.current.offsetHeight : 50;
    const top = el.getBoundingClientRect().top + window.scrollY - headerH - catNavH - 16;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  return (
    <section id="menu" style={{ background: 'var(--paper)', paddingBottom: 80 }}>

      {/* Section header */}
      <div style={{ padding: `90px ${px} 28px` }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24 }}>
          <div>
            <div className="mono" style={{ color: 'var(--clay-ink)' }}>{t(lang, 'menu.eyebrow')}</div>
            <Rich as="h2" className="section-title" html={t(lang, 'menu.title.html')}
                  style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontSize: 'clamp(48px, 7vw, 96px)', lineHeight: 0.92, marginTop: 6 }} />
          </div>
          {!isMobile && (
            <div className="mono" style={{ color: 'var(--ink-mute)', maxWidth: 360, textAlign: 'right', lineHeight: 1.7 }}>
              {t(lang, 'menu.browseInst')}
            </div>
          )}
        </div>

        {/* Cooking + tag legend */}
        <div style={{ display: 'flex', flexWrap: isMobile ? 'nowrap' : 'wrap', gap: 6, marginTop: 20, alignItems: 'center', overflowX: isMobile ? 'auto' : 'visible', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <span className="mono" style={{ color: 'var(--ink-mute)', fontSize: 9, letterSpacing: '0.1em', marginRight: 4 }}>
            {t(lang, 'menu.legend.label')}:
          </span>
          {[
            { key: 'R', label: t(lang, 'cooking.R'), color: 'var(--clay-ink)', bg: 'rgba(194,73,42,0.1)' },
            { key: 'G', label: t(lang, 'cooking.G'), color: 'var(--moss)',     bg: 'rgba(74,114,70,0.1)' },
            { key: 'F', label: t(lang, 'cooking.F'), color: '#925300',         bg: 'rgba(217,148,37,0.15)' },
          ].map(({ key, label, color, bg }) => (
            <span key={key} style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              background: bg, color, padding: '2px 9px', borderRadius: 999,
              fontFamily: 'var(--f-mono)', fontSize: 9, letterSpacing: '0.1em', fontWeight: 600,
            }}>
              {key} — {label}
            </span>
          ))}
          <span style={{ color: 'rgba(26,20,16,0.2)', fontFamily: 'var(--f-mono)', fontSize: 9 }}>·</span>
          <TagChip tag="veg"        lang={lang} small />
          <TagChip tag="vegan"      lang={lang} small />
          <TagChip tag="spicy"      lang={lang} small />
          <TagChip tag="bestseller" lang={lang} small />
        </div>
      </div>

      {/* Sticky category nav */}
      <div ref={catNavRef} style={{
        position: 'sticky', top: headerH, zIndex: 50,
        background: 'var(--paper)',
        borderBottom: '1px solid rgba(26,20,16,0.1)',
        padding: `10px ${px}`,
      }}>
        <div className="menu-cat-nav" style={{
          display: 'flex', gap: 4,
          overflowX: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none',
        }}>
          {Object.entries(MENU).map(([k]) => (
            <a key={k} href={`#menu-${k}`} onClick={e => scrollToSection(e, k)} style={{
              padding: '9px 16px', borderRadius: 999, cursor: 'pointer',
              fontFamily: 'var(--f-sans)', fontSize: 13, fontWeight: 600,
              background: activeKey === k ? 'var(--ink)' : 'transparent',
              color: activeKey === k ? 'var(--paper)' : 'var(--ink-soft)',
              textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0,
              transition: 'background 0.15s, color 0.15s',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>
              {MENU_I18N[k].label[lang]}
              <span style={{
                fontFamily: 'var(--f-mono)', fontSize: 10,
                opacity: activeKey === k ? 0.85 : 0.75,
              }}>{MENU[k].items.length}</span>
            </a>
          ))}
        </div>
      </div>

      {/* All categories stacked */}
      <div style={{ padding: `0 ${px}` }}>
        {Object.entries(MENU).map(([k, cat]) => {
          const catMeta = MENU_I18N[k];
          const isExpanded = !!expanded[k];
          const teaserItem = cat.items.find(i => i.teaser) || cat.items[0];
          const hiddenCount = cat.items.length - 1;
          return (
            <div key={k} id={`menu-${k}`} ref={el => { sectionRefs.current[k] = el; }} style={{ paddingTop: 52, paddingBottom: 12 }}>

              {/* Category header */}
              <div style={{
                padding: '18px 22px', background: 'var(--linen)', borderRadius: 12,
                borderLeft: '4px solid var(--clay)', marginBottom: 16,
                display: 'flex', justifyContent: 'space-between',
                alignItems: isMobile ? 'flex-start' : 'center',
                flexDirection: isMobile ? 'column' : 'row',
                gap: 12,
              }}>
                <div>
                  <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 26, lineHeight: 1.1, color: 'var(--ink)' }}>
                    {catMeta.label[lang]}
                  </div>
                  <div style={{ fontFamily: 'var(--f-sans)', fontSize: 14, color: 'var(--ink-soft)', lineHeight: 1.5, marginTop: 5 }}>
                    {catMeta.intro[lang]}
                  </div>
                </div>
                <span className="mono" style={{ color: 'var(--ink-mute)', whiteSpace: isMobile ? 'normal' : 'nowrap', flexShrink: isMobile ? 1 : 0 }}>
                  {cat.items.length} {t(lang, 'menu.itemsLabel')} · {catMeta.sub[lang]}
                </span>
              </div>

              {/* Teaser / full items */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(460px, 1fr))',
                gap: 12,
              }}>
                {cat.items.map((item) => {
                  const extra = !isExpanded && item !== teaserItem;
                  // The published HTML lists every dish for crawlers. The browser
                  // paints only the teaser until "show all", so the extra cards
                  // are not built again in JavaScript.
                  if (extra && typeof window !== 'undefined') return null;
                  return (
                    <div key={item.id} className={extra ? 'menu-rest' : undefined} style={!extra && !isExpanded ? { borderRadius: 14, outline: '2px solid var(--clay)', outlineOffset: 2 } : undefined}>
                      <MenuCard item={item} lang={lang} isMobile={isMobile} showImage={!extra} />
                    </div>
                  );
                })}
              </div>

              {/* Expand / collapse toggle */}
              <button
                onClick={() => toggleExpand(k)}
                style={{
                  marginTop: 12, display: 'flex', alignItems: 'center', gap: 8,
                  background: isExpanded ? 'transparent' : 'var(--clay)',
                  color: isExpanded ? 'var(--ink-soft)' : '#fff',
                  border: isExpanded ? '1px solid rgba(26,20,16,0.18)' : 'none',
                  borderRadius: 999, padding: '14px 18px', cursor: 'pointer',
                  fontFamily: 'var(--f-mono)', fontSize: 12, letterSpacing: '0.06em',
                  transition: 'background 0.15s, color 0.15s',
                }}
              >
                {isExpanded
                  ? `↑ ${t(lang, 'menu.collapse')}`
                  : `↓ ${t(lang, 'menu.showAll')} · ${hiddenCount} ${t(lang, 'menu.more')}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Order-platform callout for hosomaki / nigiri */}
      <div style={{
        margin: `24px ${px} 0`,
        padding: '14px 20px',
        background: 'var(--paper-soft)', borderRadius: 10,
        border: '1px solid rgba(26,20,16,0.08)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap',
      }}>
        <span className="mono" style={{ color: 'var(--ink-mute)', fontSize: 12 }}>
          {t(lang, 'menu.order.note')}
        </span>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <a href={JUST_EAT_URL} {...GOAT.justeat} target="_blank" rel="noopener noreferrer" className="mono" style={{
            color: 'var(--clay-ink)', fontSize: 12, textDecoration: 'none', whiteSpace: 'nowrap', fontWeight: 600,
          }}>
            Just Eat ↗
          </a>
          <a href={UBER_EATS_URL} {...GOAT.ubereats} target="_blank" rel="noopener noreferrer" className="mono" style={{
            color: 'var(--clay-ink)', fontSize: 12, textDecoration: 'none', whiteSpace: 'nowrap', fontWeight: 600,
          }}>
            Uber Eats ↗
          </a>
        </div>
      </div>

      {/* Bottom CTA */}
      <div style={{
        margin: `24px ${px} 0`,
        padding: isMobile ? '24px 22px' : '28px 36px',
        background: 'var(--ink)', color: 'var(--paper)', borderRadius: 14,
        display: 'flex', flexDirection: isMobile ? 'column' : 'row',
        justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center',
        gap: 20,
      }}>
        <div>
          <div className="mono" style={{ color: 'var(--ember)' }}>{t(lang, 'menu.cta.eyebrow')}</div>
          <Rich as="div" html={t(lang, 'menu.cta.title.html')}
                color="var(--ember)"
                style={{ fontFamily: 'var(--f-display)', fontSize: isMobile ? 28 : 36, lineHeight: 1.05, marginTop: 4 }} />
          <div style={{ fontFamily: 'var(--f-sans)', fontSize: 14, color: 'rgba(244,234,214,0.7)', marginTop: 6 }}>
            {t(lang, 'menu.cta.body')}
          </div>
        </div>
        <OrderLinks size={isMobile ? 'md' : 'lg'} lang={lang} />
      </div>
    </section>
  );
};

// ── How to Order ──
const HowToOrder = ({ lang, phase }) => {
  const isMobile = useIsMobile();
  const [ref, on] = useReveal();
  const px = isMobile ? '20px' : '56px';
  return (
    <section style={{ background: 'var(--paper-soft)', borderTop: '1px solid rgba(26,20,16,0.07)', borderBottom: '1px solid rgba(26,20,16,0.07)' }}>
      <div ref={ref} style={{
        padding: `28px ${px}`,
        display: 'flex', flexDirection: isMobile ? 'column' : 'row',
        opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(16px)',
        transition: 'opacity 0.6s ease, transform 0.6s ease',
      }}>
        {['s1', 's2', 's3'].map((s, i) => (
          <div key={s} style={{
            flex: 1,
            padding: isMobile ? '14px 0' : '0 28px',
            borderLeft: !isMobile && i > 0 ? '1px solid rgba(26,20,16,0.1)' : 'none',
            borderTop: isMobile && i > 0 ? '1px solid rgba(26,20,16,0.1)' : 'none',
            display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <span style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 32, color: 'var(--clay)', lineHeight: 1, flexShrink: 0 }}>{'0' + (i + 1)}</span>
            <div>
              <div style={{ fontFamily: 'var(--f-sans)', fontSize: 14, fontWeight: 600, color: 'var(--ink)' }}>{t(lang, phase === 'closed' && s === 's3' ? 'closure.how.s3.title' : 'how.' + s + '.title')}</div>
              <div className="mono" style={{ color: 'var(--ink-mute)', marginTop: 2, fontSize: 11 }}>{t(lang, phase === 'closed' && s === 's3' ? 'closure.how.s3.body' : 'how.' + s + '.body')}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

// ── Location ──
const LocationBlock = ({ lang, phase, startLabel }) => {
  const isMobile = useIsMobile();
  const [ref, on] = useReveal();
  const px = isMobile ? '24px' : '56px';
  const py = isMobile ? '64px' : '100px';
  return (
    <section id="find" style={{ background: 'var(--paper-soft)', padding: `${py} ${px}` }}>
      <div ref={ref} style={{
        opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(32px)',
        transition: 'opacity 0.8s ease, transform 0.8s ease',
      }}>
        <div style={{ marginBottom: 28 }}>
          <div className="mono" style={{ color: 'var(--clay-ink)' }}>{t(lang, 'loc.eyebrow')}</div>
          <Rich as="h2" className="section-title" html={t(lang, phase === 'closed' ? 'closure.loc.title.html' : 'loc.title.html')}
                style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontSize: 'clamp(44px, 6vw, 88px)', lineHeight: 0.95, marginTop: 4 }} />
          {!isMobile && (
            <div className="mono" style={{ color: 'var(--ink-mute)', maxWidth: 360, lineHeight: 1.7, marginTop: 12 }}>
              {t(lang, phase === 'closed' ? 'closure.loc.hint' : 'loc.hint')}
            </div>
          )}
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : '1.4fr 1fr',
          gap: 24,
        }}>
          {!isMobile && (
            <div style={{ borderRadius: 14, overflow: 'hidden', flexShrink: 0 }}>
              <img
                src="/hiraya-storefront.webp"
                alt={t(lang, 'alt.storefront')}
                loading="lazy"
                fetchpriority="low"
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </div>
          )}
          <div style={{ background: 'var(--ink)', color: 'var(--paper)', borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ height: 240, position: 'relative', overflow: 'hidden' }}>
              <iframe
                title="Hiraya location"
                src={MAPS_EMBED_URL}
                width="100%"
                height="100%"
                style={{ border: 0, display: 'block' }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div style={{
              padding: '24px 28px',
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
              gap: isMobile ? 20 : 24,
            }}>
              <div>
                <div style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: isMobile ? 40 : 56, lineHeight: 1 }}>Binningen</div>
                <div className="mono" style={{ color: 'var(--ember)', marginTop: 6 }}>{STREET} · {POSTAL_CITY.split(' ')[0]}</div>
                <div className="mono" style={{ color: 'rgba(244,234,214,0.6)', marginTop: 4 }}>{PHONE_DISPLAY}</div>
              </div>
              <div style={{ fontFamily: 'var(--f-sans)', fontSize: 14, lineHeight: 1.6 }}>
                <div className="mono" style={{ color: 'var(--ember)', marginBottom: 6 }}>{t(lang, 'loc.hours.label')}</div>
                {phase === 'closed' ? (
                  <>
                    <div>{t(lang, 'closure.hours.status')}</div>
                    <div style={{ color: 'rgba(244,234,214,0.65)', fontFamily: 'var(--f-mono)', fontSize: 12 }}>{fill(t(lang, 'closure.hours.range'), { start: startLabel })}</div>
                    <div style={{ color: 'rgba(244,234,214,0.72)', fontFamily: 'var(--f-mono)', fontSize: 11, marginTop: 4 }}>{t(lang, 'closure.hours.note')}</div>
                  </>
                ) : (
                  <>
                    <div>{t(lang, 'loc.hours.days')}</div>
                    <div style={{ color: 'rgba(244,234,214,0.65)', fontFamily: 'var(--f-mono)', fontSize: 12 }}>{HOURS_LONG}</div>
                    <div style={{ color: 'rgba(244,234,214,0.72)', fontFamily: 'var(--f-mono)', fontSize: 11, marginTop: 4 }}>{t(lang, 'loc.hours.closed')}</div>
                  </>
                )}
              </div>
            </div>
            <div style={{ padding: '0 28px 24px', display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              {phase === 'closed' ? (
                <OrderLinks size="sm" lang={lang} />
              ) : (
                <a href={MAPS_URL} {...GOAT.directions} target="_blank" rel="noopener noreferrer"
                   style={{ background: 'var(--clay)', color: '#fff', padding: '12px 18px', borderRadius: 999, fontFamily: 'var(--f-sans)', fontSize: 13, fontWeight: 600, textDecoration: 'none' }}>
                  {t(lang, 'cta.route')} →
                </a>
              )}
              {phase === 'closed' ? (
                <a href={MAPS_URL} {...GOAT.directions} target="_blank" rel="noopener noreferrer"
                   style={{ background: 'transparent', color: 'var(--paper)', padding: '12px 18px', borderRadius: 999, fontFamily: 'var(--f-sans)', fontSize: 13, fontWeight: 600, border: '1px solid rgba(244,234,214,0.3)', textDecoration: 'none' }}>
                  {t(lang, 'cta.route')} →
                </a>
              ) : (
                <a href={`tel:${PHONE_TEL}`} {...GOAT.phone}
                   style={{ background: 'transparent', color: 'var(--paper)', padding: '12px 18px', borderRadius: 999, fontFamily: 'var(--f-sans)', fontSize: 13, fontWeight: 600, border: '1px solid rgba(244,234,214,0.3)', textDecoration: 'none' }}>
                  {t(lang, 'cta.reserve')}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ── Catering ──
const Catering = ({ lang }) => {
  const isMobile = useIsMobile();
  const [ref, on] = useReveal();
  const px = isMobile ? '24px' : '56px';
  const py = isMobile ? '64px' : '100px';
  return (
    <section id="catering" style={{ background: 'var(--paper)', padding: `${py} ${px}` }}>
      <div ref={ref} style={{
        maxWidth: 680,
        opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(32px)',
        transition: 'opacity 0.8s ease, transform 0.8s ease',
      }}>
        <div className="mono" style={{ color: 'var(--clay-ink)' }}>{t(lang, 'cat.eyebrow')}</div>
        <Rich as="h2" className="section-title" html={t(lang, 'cat.title.html')}
              style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontSize: 'clamp(44px, 6vw, 88px)', lineHeight: 0.95, marginTop: 8 }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 20 }}>
          {['cat.use.birthday', 'cat.use.office', 'cat.use.wedding', 'cat.use.sushi'].map(key => (
            <span key={key} style={{
              fontFamily: 'var(--f-mono)', fontSize: 11, letterSpacing: '0.07em',
              padding: '6px 14px', borderRadius: 999,
              border: '1px solid rgba(194,73,42,0.4)', color: 'var(--clay-ink)',
            }}>
              {t(lang, key)}
            </span>
          ))}
        </div>
        <p style={{ fontFamily: 'var(--f-sans)', fontSize: isMobile ? 16 : 18, lineHeight: 1.55, marginTop: 20, color: 'var(--ink-soft)' }}>
          {t(lang, 'cat.body')}
        </p>
        <div style={{ marginTop: 32 }}>
          <a href={`mailto:${EMAIL}`} style={{ background: 'var(--ink)', color: 'var(--paper)', padding: '16px 22px', borderRadius: 999, fontFamily: 'var(--f-sans)', fontSize: 14, fontWeight: 700, textDecoration: 'none', display: 'inline-block' }}>
            {t(lang, 'cta.request')} →
          </a>
        </div>
      </div>
    </section>
  );
};

// ── Chef Story ──
const Story = ({ lang }) => {
  const isMobile = useIsMobile();
  const [ref, on] = useReveal();
  const px = isMobile ? '24px' : '56px';
  const py = isMobile ? '64px' : '100px';
  return (
    <section id="about" style={{ background: 'var(--paper-soft)', padding: `${py} ${px}` }}>
      <div ref={ref} style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '0.9fr 1.4fr',
        gap: isMobile ? 36 : 80,
        alignItems: isMobile ? 'start' : 'center',
        opacity: on ? 1 : 0, transform: on ? 'none' : 'translateY(32px)',
        transition: 'opacity 0.8s ease, transform 0.8s ease',
      }}>
        <div>
          <div className="mono" style={{ color: 'var(--clay-ink)' }}>{t(lang, 'story.eyebrow')}</div>
          <h2 className="section-title" style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontSize: 'clamp(36px, 5vw, 72px)', lineHeight: 0.98, marginTop: 14 }}>
            {t(lang, 'story.title.l1')}<br/>
            <span style={{ fontStyle: 'italic', color: 'var(--clay)' }}>{t(lang, 'story.title.l2')}</span><br/>
            {t(lang, 'story.title.l3')}
          </h2>
          <div style={{ marginTop: 24, width: isMobile ? '60%' : 280 }}>
            <img
              src="/chef-gher.webp"
              alt={t(lang, 'alt.chef')}
              loading="lazy"
              fetchpriority="low"
              style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', objectPosition: 'center top', borderRadius: 14, display: 'block' }}
            />
          </div>
        </div>
        <div>
          <p style={{ fontFamily: 'var(--f-sans)', fontSize: isMobile ? 16 : 19, lineHeight: 1.6, color: 'var(--ink-soft)', margin: 0 }}>
            {t(lang, 'story.body')}
          </p>
          <p style={{ fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: isMobile ? 24 : 30, color: 'var(--clay)', marginTop: 24, lineHeight: 1.25, marginBottom: 8 }}>
            {t(lang, 'story.quote')}
          </p>
          {t(lang, 'story.quoteGloss') && (
            <p className="mono" style={{ color: 'var(--ink-mute)', margin: 0 }}>
              {t(lang, 'story.quoteGloss')}
            </p>
          )}
          <div style={{ display: 'flex', gap: isMobile ? 20 : 32, marginTop: 32, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontFamily: 'var(--f-display)', fontSize: isMobile ? 44 : 56, lineHeight: 1, color: 'var(--ink)' }}>2025</div>
              <div className="mono" style={{ color: 'var(--ink-mute)', marginTop: 4 }}>{t(lang, 'story.stat.founded')}</div>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--f-display)', fontSize: isMobile ? 44 : 56, lineHeight: 1, color: 'var(--clay)' }}>{RATING_VALUE}★</div>
              <div className="mono" style={{ color: 'var(--ink-mute)', marginTop: 4 }}>{RATING_SOURCE[lang] || RATING_SOURCE.de}</div>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--f-display)', fontSize: isMobile ? 44 : 56, lineHeight: 1, color: 'var(--ink)' }}>25<span style={{ fontSize: 22 }}>min</span></div>
              <div className="mono" style={{ color: 'var(--ink-mute)', marginTop: 4 }}>{t(lang, 'story.stat.delivery')}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// ── Footer ──
const Footer = ({ lang, onLang, phase }) => {
  const isMobile = useIsMobile();
  const px = isMobile ? '24px' : '56px';
  return (
    <footer style={{ background: 'var(--ink)', color: 'var(--paper)' }}>
      <Inabel height={32} variant="full" seed={951} />
      <div style={{
        padding: `${isMobile ? 48 : 60}px ${px} 30px`,
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr 1fr' : '2fr 1fr 1fr 1fr',
        gap: isMobile ? 32 : 48,
      }}>
        <div style={{ gridColumn: isMobile ? '1 / -1' : 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <DualGlyph size={isMobile ? 36 : 48} color="var(--ember)" />
            <div>
              <div style={{ fontFamily: 'var(--f-display)', fontSize: isMobile ? 36 : 44, lineHeight: 1 }}>
                Hira<span style={{ fontStyle: 'italic', color: 'var(--ember)' }}>ya</span>
              </div>
              <div className="mono" style={{ color: 'var(--ember)', fontSize: 9, marginTop: 4 }}>fusion sushi &amp; poke</div>
            </div>
          </div>
          <p style={{ fontFamily: 'var(--f-sans)', fontSize: 14, color: 'rgba(244,234,214,0.6)', lineHeight: 1.55, marginTop: 18, maxWidth: 380 }}>
            {t(lang, 'footer.tagline')}
          </p>
        </div>
        <div style={{ fontFamily: 'var(--f-sans)', fontSize: 13, lineHeight: 2 }}>
          <div className="mono" style={{ color: 'var(--ember)', marginBottom: 6 }}>{t(lang, 'footer.col.order')}</div>
          <div><a href={JUST_EAT_URL} {...GOAT.justeat} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>Just Eat ↗</a></div>
          <div><a href={UBER_EATS_URL} {...GOAT.ubereats} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>Uber Eats ↗</a></div>
          <div><a href={`mailto:${EMAIL}`} style={{ color: 'inherit', textDecoration: 'none' }}>{t(lang, 'cta.request')}</a></div>
          <div><a href={`tel:${PHONE_TEL}`} {...GOAT.phone} style={{ color: 'inherit', textDecoration: 'none' }}>{PHONE_DISPLAY}</a></div>
        </div>
        <div style={{ fontFamily: 'var(--f-sans)', fontSize: 13, lineHeight: 2 }}>
          <div className="mono" style={{ color: 'var(--ember)', marginBottom: 6 }}>{t(lang, 'footer.col.loc')}</div>
          <div>{STREET}</div>
          <div>4102 Binningen</div>
          <div>{phase === 'closed' ? t(lang, 'closure.footer.line') : `${t(lang, 'loc.hours.days')} ${HOURS_SHORT}`}</div>
          <div><a href={MAPS_URL} {...GOAT.directions} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>{t(lang, 'cta.route')}</a></div>
        </div>
        <div style={{ fontFamily: 'var(--f-sans)', fontSize: 13, lineHeight: 2 }}>
          <div className="mono" style={{ color: 'var(--ember)', marginBottom: 6 }}>{t(lang, 'footer.col.follow')}</div>
          <div><a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>Instagram</a></div>
          <div><a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>Facebook</a></div>
        </div>
      </div>
      <div style={{
        padding: `24px ${px}`, textAlign: 'center',
        borderTop: '1px solid rgba(244,234,214,0.1)',
        fontFamily: 'var(--f-display)', fontStyle: 'italic', fontSize: 22,
        color: 'var(--ember)', letterSpacing: '0.01em',
      }}>
        {t(lang, 'footer.thanksAll')}
      </div>
      <div style={{ padding: `16px ${px} 28px`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(244,234,214,0.06)', color: 'rgba(244,234,214,0.72)', flexWrap: 'wrap', gap: 12 }}>
        <span className="mono">{t(lang, 'footer.copy')}</span>
        <LangPills lang={lang} onLang={onLang} tone="dark" />
      </div>
    </footer>
  );
};

const FISH_ROWS = [
  ['fish.salmon', 'fish.salmon.origin'],
  ['fish.tuna', 'fish.tuna.origin'],
  ['fish.ebi', 'fish.ebi.origin'],
  ['fish.surimi', 'fish.surimi.origin'],
];

const FAQ_KEYS = [
  ['faq.q.hours', 'faq.a.hours'],
  ['faq.q.where', 'faq.a.where'],
  ['faq.q.delivery', 'faq.a.delivery'],
  ['faq.q.pickup', 'faq.a.pickup'],
  ['faq.q.dinein', 'faq.a.dinein'],
  ['faq.q.catering', 'faq.a.catering'],
  ['faq.q.veg', 'faq.a.veg'],
  ['faq.q.allergens', 'faq.a.allergens'],
];

function dishesTagged(lang, tag) {
  const names = [];
  for (const cat of Object.values(MENU)) {
    for (const item of cat.items) {
      if (!item.tags || item.tags.indexOf(tag) < 0) continue;
      const tr = (ITEM_I18N[item.id] && (ITEM_I18N[item.id][lang] || ITEM_I18N[item.id].de)) || {};
      names.push(tr.name || item.name);
    }
  }
  return names.join(', ');
}

// Answers already on the site, plus Gerwin's allergen note and the fish declaration.
// No per-dish allergen list and no allergen markup.
const Faq = ({ lang }) => {
  const isMobile = useIsMobile();
  const px = isMobile ? '24px' : '56px';
  const py = isMobile ? '64px' : '96px';
  const vars = {
    street: STREET,
    city: POSTAL_CITY,
    phone: PHONE_DISPLAY,
    email: EMAIL,
    veg: dishesTagged(lang, 'veg'),
    vegan: dishesTagged(lang, 'vegan'),
  };
  const entries = FAQ_KEYS.map(([q, a]) => ({ q: t(lang, q), a: fill(t(lang, a), vars) }));
  const fish = FISH_ROWS.map(([name, origin]) => ({ name: t(lang, name), origin: t(lang, origin) }));
  const fishAnswer = fish.map(row => `${row.name}: ${row.origin}`).join('. ');
  const entities = entries.concat([{ q: t(lang, 'faq.q.fish'), a: fishAnswer }]);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entities.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
  return (
    <section id="faq" style={{ background: 'var(--paper)', padding: `${py} ${px}`, borderTop: '1px solid rgba(26,20,16,0.06)' }}>
      <div className="mono" style={{ color: 'var(--clay-ink)' }}>{t(lang, 'faq.eyebrow')}</div>
      <h2 className="section-title" style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontSize: 'clamp(44px, 6vw, 80px)', lineHeight: 0.95, marginTop: 8 }}>
        {t(lang, 'faq.title')}
      </h2>
      <div style={{ marginTop: 28, display: 'grid', gap: 22, maxWidth: 760 }}>
        {entries.map(({ q, a }) => (
          <div key={q}>
            <h3 style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontStyle: 'italic', fontSize: isMobile ? 24 : 28, lineHeight: 1.15, margin: 0, color: 'var(--ink)' }}>{q}</h3>
            <p style={{ fontFamily: 'var(--f-sans)', fontSize: 16, lineHeight: 1.55, color: 'var(--ink-soft)', margin: '8px 0 0' }}>{a}</p>
          </div>
        ))}
        <div id="fish">
          <h3 style={{ fontFamily: 'var(--f-display)', fontWeight: 400, fontStyle: 'italic', fontSize: isMobile ? 24 : 28, lineHeight: 1.15, margin: 0, color: 'var(--ink)' }}>{t(lang, 'faq.q.fish')}</h3>
          <dl style={{ margin: '12px 0 0', display: 'grid', gap: 0 }}>
            {fish.map(row => (
              <div key={row.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, borderBottom: '1px solid rgba(26,20,16,0.1)', padding: '10px 0', fontFamily: 'var(--f-sans)', fontSize: 16 }}>
                <dt style={{ margin: 0, color: 'var(--ink)' }}>{row.name}</dt>
                <dd style={{ margin: 0, color: 'var(--ink-soft)' }}>{row.origin}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
    </section>
  );
};

// ── Top-level Website component ──
export const Website = () => {
  const [lang, setLang] = useLang();
  const [{ now }] = useState(() => resolveNow(
    typeof window !== 'undefined' ? window.location.search : '',
    import.meta.env.VITE_TODAY || '',
  ));
  const phase = closurePhase(now);
  const dayStatus = shopDayStatus(now);
  const startLabel = formatDayMonth(RENOVATION.closedFrom, lang);
  const [splashDone, setSplashDone] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.__HIRAYA_PRERENDER__) return true;
    try { return !!sessionStorage.getItem('splash-seen'); } catch { return false; }
  });
  const handleSplashDone = () => {
    try { sessionStorage.setItem('splash-seen', '1'); } catch {}
    setSplashDone(true);
  };
  // While a notice is up, skip the splash so the closure is the first thing on screen.
  const showSplash = phase === 'normal' && !splashDone;
  return (
    <div style={{ width: '100%', background: 'var(--paper)', fontFamily: 'var(--f-sans)', color: 'var(--ink)' }}>
      {showSplash && <SplashIntro onDone={handleSplashDone} />}
      <Nav lang={lang} onLang={setLang} phase={phase} dayStatus={dayStatus} startLabel={startLabel} />
      <main>
        <Hero lang={lang} />
        <MarqueeStrip />
        <FusionStory lang={lang} />
        <Menu lang={lang} layoutKey={`${phase}:${lang}`} />
        <HowToOrder lang={lang} phase={phase} />
        <LocationBlock lang={lang} phase={phase} startLabel={startLabel} />
        <Catering lang={lang} />
        <Story lang={lang} />
        <Faq lang={lang} />
      </main>
      <Footer lang={lang} onLang={setLang} phase={phase} />
    </div>
  );
};
