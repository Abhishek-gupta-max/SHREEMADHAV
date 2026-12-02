import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '../../context/LanguageContext.jsx';
import { Button } from '../common/Button.jsx';
import { Icon } from '../common/Icon.jsx';
import './AnnouncementPopup.css';

const CLOSE_MS = 220; // matches the fade-out in AnnouncementPopup.css

/**
 * Site-wide announcement shown immediately every time the website is opened
 * or reloaded. It lives in the public layout, so moving between pages inside
 * the site does not bring it back. It stays open until the visitor dismisses
 * it (X, "Continue to website", Esc or the backdrop).
 */
export function AnnouncementPopup() {
  const t = useT();
  const [state, setState] = useState('open'); // open | closing | hidden
  const dialogRef = useRef(null);
  const continueRef = useRef(null);
  const returnFocusRef = useRef(null);

  const close = useCallback(() => {
    setState((current) => (current === 'open' ? 'closing' : current));
  }, []);

  useEffect(() => {
    if (state !== 'closing') return undefined;
    const timer = window.setTimeout(() => {
      setState('hidden');
      returnFocusRef.current?.focus?.({ preventScroll: true });
    }, CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  // While open: lock page scroll, focus the main action, Esc closes, Tab stays inside.
  useEffect(() => {
    if (state !== 'open') return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    continueRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll('button, a[href]');
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
    };
  }, [state, close]);

  if (state === 'hidden') return null;

  return (
    <div
      className={`announce ${state === 'closing' ? 'is-closing' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        className="announce__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="announce-title"
        aria-describedby="announce-text"
      >
        <button type="button" className="announce__close" onClick={close} aria-label={t('site.announcement.close')}>
          <Icon name="close" size={20} strokeWidth={2} />
        </button>

        <div className="announce__visual" aria-hidden="true">
          <span className="announce__ring" />
          <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M24 5 9.5 10.5v10.6c0 9.3 6.2 16.6 14.5 19.4 8.3-2.8 14.5-10.1 14.5-19.4V10.5L24 5Z" />
            <path d="m17.5 23.5 4.6 4.6 8.4-9.1" />
          </svg>
        </div>

        <p className="announce__eyebrow">{t('site.announcement.eyebrow')}</p>
        <h2 id="announce-title" className="announce__title">
          {t('site.announcement.title')}
        </h2>

        <span className="announce__badge">
          <span className="announce__dot" aria-hidden="true" />
          {t('site.announcement.badge')}
        </span>

        <p id="announce-text" className="announce__text">
          {t('site.announcement.text')}
        </p>

        <div className="announce__actions">
          <Button ref={continueRef} size="lg" icon="arrow-right" onClick={close} className="announce__continue">
            {t('site.announcement.continue')}
          </Button>
        </div>
      </div>
    </div>
  );
}
