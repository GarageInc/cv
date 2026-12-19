import { useEffect, useState } from 'react';

const TIPS = [
  'It looks like you are reading a resume.',
  'Vacancy Matcher can shorten this resume for a job post.',
  'The GitHub window also lists the npm packages.',
];

export default function WallpaperMotion() {
  const [tip, setTip] = useState(0);
  const [assistantOpen, setAssistantOpen] = useState(true);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return;

    const tipTimer = window.setInterval(() => {
      setTip((current) => (current + 1) % TIPS.length);
    }, 7000);

    return () => window.clearInterval(tipTimer);
  }, []);

  if (!assistantOpen) return null;

  return (
    <div className="wallpaper-motion">
      <aside className="paper-assistant">
        <div className="paper-bubble" role="status">
          <button type="button" className="paper-close" onClick={() => setAssistantOpen(false)} aria-label="Hide assistant">
            ×
          </button>
          <p>{TIPS[tip]}</p>
        </div>
        <svg className="paper-clip" viewBox="0 0 100 140" aria-hidden="true">
          <path
            className="clip-wire"
            d="M58 36c0-14-28-14-28 2v62c0 18 34 18 34-2V52c0-12-20-12-20 2v40"
          />
          <g className="clip-eyes">
            <ellipse cx="36" cy="58" rx="9" ry="11" fill="#fff" stroke="#243044" strokeWidth="1.6" />
            <ellipse cx="58" cy="58" rx="9" ry="11" fill="#fff" stroke="#243044" strokeWidth="1.6" />
            <circle className="clip-pupil" cx="37.5" cy="60" r="3.6" fill="#1d2430" />
            <circle className="clip-pupil" cx="59.5" cy="60" r="3.6" fill="#1d2430" />
            <circle cx="39" cy="57.5" r="1.3" fill="#fff" />
            <circle cx="61" cy="57.5" r="1.3" fill="#fff" />
          </g>
          <path d="M28 42c5-4 12-4 16 0" fill="none" stroke="#243044" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M50 42c5-4 12-4 16 0" fill="none" stroke="#243044" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </aside>
    </div>
  );
}
