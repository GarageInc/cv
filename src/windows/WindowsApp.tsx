import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { resumeData } from '../data/resumeData';
import type { ResumeProfile } from '../data/profileData';
import { analyzeVacancy, tailorResume, type MatchResult } from './bm25';
import { deskPackages, deskProducts, deskRepos } from './deskData';
import {
  DisplayPanel,
  ExplorerPanel,
  Minesweeper,
  Screensaver,
  notepadText,
  type SaverId,
  type ThemeId,
} from './deskExtras';
import { startAmbientMusic, stopAmbientMusic } from './ambientMusic';
import wallpaperUrl from './wallpaper.jpg';
import WallpaperMotion from './WallpaperMotion';
import '../doom/DoomApp.css';

const DoomApp = lazy(() => import('../doom/DoomApp'));

type WindowId = 'about' | 'experience' | 'github' | 'matcher' | 'contact' | 'skills' | 'recommendations' | 'computer' | 'notepad' | 'minesweeper' | 'display';

interface DeskWindow {
  id: WindowId;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  open: boolean;
}

const WINDOW_META: Record<WindowId, { title: string; label: string; w: number; h: number }> = {
  about: { title: 'About Me', label: 'About Me', w: 420, h: 390 },
  experience: { title: 'Experience', label: 'Experience', w: 560, h: 460 },
  github: { title: 'GitHub — GarageInc', label: 'GitHub', w: 520, h: 440 },
  matcher: { title: 'Vacancy Matcher', label: 'Vacancy Matcher', w: 500, h: 480 },
  contact: { title: 'Contact', label: 'Contact', w: 380, h: 280 },
  skills: { title: 'Skills', label: 'Skills', w: 440, h: 320 },
  recommendations: { title: 'Recommendations', label: 'Recommendations', w: 520, h: 440 },
  computer: { title: 'My Computer', label: 'My Computer', w: 520, h: 380 },
  notepad: { title: 'Resume.txt - Notepad', label: 'Notepad', w: 460, h: 400 },
  minesweeper: { title: 'Minesweeper', label: 'Minesweeper', w: 280, h: 360 },
  display: { title: 'Display Properties', label: 'Display', w: 420, h: 360 },
};

const DESKTOP_ORDER: WindowId[] = ['about', 'experience', 'github', 'skills', 'matcher', 'recommendations', 'contact', 'computer'];
const DESK_SHORTCUTS = [...DESKTOP_ORDER, 'minesweeper', 'doom'] as const;
type DeskShortcut = (typeof DESK_SHORTCUTS)[number];
const EXTRA_IDS = new Set<WindowId>(['computer', 'notepad', 'minesweeper', 'display']);

function shortcutLabel(id: DeskShortcut) {
  return id === 'doom' ? 'Doom' : WINDOW_META[id].label;
}

type IconPoint = { x: number; y: number };

const ICON_W = 76;
const ICON_H = 76;
const ICON_ORIGIN = { x: 10, y: 12 };

function defaultIconPositions(order: readonly DeskShortcut[] = DESK_SHORTCUTS): Record<DeskShortcut, IconPoint> {
  const height = typeof window === 'undefined' ? 800 : window.innerHeight;
  const rows = Math.max(1, Math.floor((height - 46 - ICON_ORIGIN.y) / ICON_H));
  return Object.fromEntries(
    order.map((id, index) => {
      const col = Math.floor(index / rows);
      const row = index % rows;
      return [id, { x: ICON_ORIGIN.x + col * (ICON_W + 10), y: ICON_ORIGIN.y + row * ICON_H }];
    }),
  ) as Record<DeskShortcut, IconPoint>;
}

function clampIcon(point: IconPoint, width: number, height: number): IconPoint {
  return {
    x: Math.min(Math.max(0, point.x), Math.max(0, width - ICON_W)),
    y: Math.min(Math.max(0, point.y), Math.max(0, height - 30 - ICON_H)),
  };
}

function snapIcon(point: IconPoint, width: number, height: number): IconPoint {
  const x = ICON_ORIGIN.x + Math.round((point.x - ICON_ORIGIN.x) / (ICON_W + 10)) * (ICON_W + 10);
  const y = ICON_ORIGIN.y + Math.round((point.y - ICON_ORIGIN.y) / ICON_H) * ICON_H;
  return clampIcon({ x, y }, width, height);
}

function storedIconPositions(): Record<DeskShortcut, IconPoint> {
  const fallback = defaultIconPositions();
  try {
    const raw = localStorage.getItem('windows-cv-icons');
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Record<DeskShortcut, IconPoint>>;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const next = { ...fallback };
    for (const id of DESK_SHORTCUTS) {
      const point = parsed[id];
      if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) next[id] = clampIcon(point, width, height);
    }
    return next;
  } catch {
    return fallback;
  }
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storedTheme(): ThemeId {
  const value = readStored('windows-cv-theme');
  return value === 'olive' || value === 'silver' ? value : 'blue';
}

function storedSaver(): SaverId {
  const value = readStored('windows-cv-saver');
  return value === 'stars' || value === 'none' ? value : 'pipes';
}

function clampWindow(item: DeskWindow, width: number, height: number): DeskWindow {
  const maxW = Math.max(280, width - 16);
  const maxH = Math.max(180, height - 46);
  const w = Math.min(item.w, maxW);
  const h = Math.min(item.h, maxH);
  const x = Math.min(Math.max(0, item.x), Math.max(0, width - 96));
  const y = Math.min(Math.max(0, item.y), Math.max(0, height - 58));
  return { ...item, x, y, w, h };
}

function initialWindows(): DeskWindow[] {
  const width = typeof window === 'undefined' ? 1440 : window.innerWidth;
  const height = typeof window === 'undefined' ? 900 : window.innerHeight;
  const left = 108;
  const gap = 12;
  const usable = Math.max(520, width - left - 16);
  const aboutW = Math.min(400, Math.max(280, Math.round(usable * 0.32)));
  const matcherW = Math.min(400, Math.max(280, Math.round(usable * 0.3)));
  const experienceW = Math.max(280, usable - aboutW - matcherW - gap * 2);
  const experienceX = left + aboutW + gap;
  const matcherX = experienceX + experienceW + gap;
  const extras: DeskWindow[] = (['computer', 'notepad', 'minesweeper', 'display'] as WindowId[]).map((id, index) => ({
    id,
    title: WINDOW_META[id].title,
    x: 140 + index * 24,
    y: 48 + index * 18,
    w: WINDOW_META[id].w,
    h: WINDOW_META[id].h,
    z: 1,
    minimized: false,
    maximized: false,
    open: false,
  }));
  const windows: DeskWindow[] = [
    { id: 'about', title: WINDOW_META.about.title, x: left, y: 18, w: aboutW, h: 380, z: 3, minimized: false, maximized: false, open: true },
    { id: 'experience', title: WINDOW_META.experience.title, x: experienceX, y: 12, w: experienceW, h: 440, z: 4, minimized: false, maximized: false, open: true },
    { id: 'matcher', title: WINDOW_META.matcher.title, x: matcherX, y: 28, w: matcherW, h: 450, z: 5, minimized: false, maximized: false, open: true },
    { id: 'github', title: WINDOW_META.github.title, x: left + 24, y: 360, w: 520, h: 340, z: 2, minimized: true, maximized: false, open: true },
    { id: 'skills', title: WINDOW_META.skills.title, x: Math.min(560, Math.max(left, width - 440)), y: 430, w: 420, h: 280, z: 1, minimized: true, maximized: false, open: true },
    { id: 'contact', title: WINDOW_META.contact.title, x: Math.min(900, Math.max(left, width - 380)), y: 460, w: 360, h: 250, z: 1, minimized: true, maximized: false, open: true },
    { id: 'recommendations', title: WINDOW_META.recommendations.title, x: left + 48, y: 300, w: 520, h: 420, z: 2, minimized: true, maximized: false, open: true },
    ...extras,
  ];
  return windows.map((item) => clampWindow(item, width, height));
}

function DesktopIcon({ id }: { id: WindowId }) {
  const icons: Record<WindowId, ReactNode> = {
    about: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="6" width="32" height="36" rx="2" fill="#f4f1e4" stroke="#3d5a80" />
        <circle cx="24" cy="18" r="6" fill="#5b8def" />
        <path d="M14 34c2-6 18-6 20 0" fill="#5b8def" />
      </svg>
    ),
    experience: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M8 16h12l4 4h16v20H8z" fill="#f2c14e" stroke="#8a6a12" />
        <path d="M8 16h12l3 4H8z" fill="#ffe08a" />
      </svg>
    ),
    github: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="7" y="8" width="34" height="32" rx="3" fill="#24292f" />
        <path d="M20 16l-8 8 8 8M28 16l8 8-8 8" fill="none" stroke="#f0f3f6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    skills: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="9" y="7" width="30" height="34" rx="2" fill="#eef4ff" stroke="#2f5fad" />
        <path d="M15 16l3 3 6-7M15 26l3 3 6-7M15 36l3 3 6-7" fill="none" stroke="#2f9e44" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M28 17h8M28 27h8M28 37h6" stroke="#2f5fad" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
    matcher: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="10" width="32" height="24" rx="2" fill="#fff" stroke="#2f5fad" />
        <path d="M14 28l6-8 5 5 8-11" stroke="#2f9e44" strokeWidth="2.5" fill="none" />
        <rect x="16" y="36" width="16" height="3" fill="#6b7280" />
      </svg>
    ),
    contact: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="7" y="12" width="34" height="24" rx="2" fill="#fff4d6" stroke="#8a6a12" />
        <path d="M8 14l16 12 16-12" stroke="#8a6a12" strokeWidth="2" fill="none" />
      </svg>
    ),
    recommendations: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="7" width="32" height="28" rx="2" fill="#fff8e8" stroke="#8a6a12" />
        <path d="M16 16h16M16 22h12M16 28h14" stroke="#8a6a12" strokeWidth="2" strokeLinecap="round" />
        <path d="M18 35l-4 6 8-4h12" fill="#f2c14e" stroke="#8a6a12" />
      </svg>
    ),
    computer: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="4" y="8" width="26" height="20" rx="2" fill="#2f5f9a" stroke="#16365f" />
        <rect x="8" y="12" width="18" height="12" fill="#8fd0ff" />
        <rect x="12" y="30" width="10" height="3" fill="#1d3f6e" />
        <rect x="32" y="10" width="12" height="28" rx="1" fill="#3d4d63" stroke="#1b2430" />
        <circle cx="38" cy="16" r="1.6" fill="#2f9e44" />
        <path d="M35 22h6M35 26h6" stroke="#5c6573" strokeWidth="1.5" />
      </svg>
    ),
    notepad: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="10" y="6" width="24" height="34" rx="1" fill="#fff8e8" stroke="#6b7280" />
        <path d="M14 8v30" stroke="#7eb6ef" strokeWidth="1.6" />
        <path d="M17 15h12M17 21h12M17 27h8" stroke="#6b7280" strokeWidth="2" />
        <path d="M28 34l10-10 4 4-10 10h-4z" fill="#f2c14e" stroke="#8a6a12" />
      </svg>
    ),
    minesweeper: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="8" y="8" width="32" height="32" fill="#c0c0c0" stroke="#404040" />
        <circle cx="24" cy="26" r="8" fill="#222" />
        <path d="M24 12v6M24 34v4M12 26h6M30 26h6" stroke="#222" strokeWidth="2" />
      </svg>
    ),
    display: (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="6" y="8" width="36" height="24" rx="2" fill="#dfe7f5" stroke="#2f5fad" />
        <rect x="11" y="13" width="8" height="8" fill="#245edc" />
        <rect x="21" y="13" width="8" height="8" fill="#6b7c3a" />
        <rect x="31" y="13" width="6" height="8" fill="#c5c9d1" stroke="#8e8e96" />
        <rect x="18" y="34" width="12" height="3" fill="#6b7280" />
      </svg>
    ),
  };
  return icons[id];
}

function DoomIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="6" y="8" width="36" height="32" rx="2" fill="#2a1a12" stroke="#8a6232" />
      <path d="M10 34 24 14 38 34Z" fill="#4a3020" />
      <circle cx="20" cy="26" r="2.2" fill="#e0a24a" />
      <circle cx="28" cy="26" r="2.2" fill="#e0a24a" />
    </svg>
  );
}

function CaptionIcon({ kind }: { kind: 'min' | 'max' | 'restore' | 'close' }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      {kind === 'min' && <path d="M3 11.5h10" stroke="currentColor" strokeWidth="1.8" />}
      {kind === 'max' && <rect x="3.5" y="3.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.6" />}
      {kind === 'restore' && (
        <>
          <path d="M6 4.5h6.5V11" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <rect x="3.5" y="6.5" width="7" height="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </>
      )}
      {kind === 'close' && <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" />}
    </svg>
  );
}

function WindowsApp({ profile }: { profile: ResumeProfile }) {
  const [windows, setWindows] = useState<DeskWindow[]>(initialWindows);
  const [startOpen, setStartOpen] = useState(false);
  const [selectedIcon, setSelectedIcon] = useState<DeskShortcut | null>(null);
  const [clock, setClock] = useState(() => new Date());
  const [vacancy, setVacancy] = useState('');
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [printMode, setPrintMode] = useState<'full' | 'tailored' | null>(null);
  const [activeCompany, setActiveCompany] = useState(resumeData.experience[0]?.company ?? '');
  const [theme, setTheme] = useState<ThemeId>(storedTheme);
  const [saver, setSaver] = useState<SaverId>(storedSaver);
  const [saverOn, setSaverOn] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [note, setNote] = useState(() => notepadText(profile));
  const [iconOrder, setIconOrder] = useState<DeskShortcut[]>([...DESK_SHORTCUTS]);
  const [iconPos, setIconPos] = useState<Record<DeskShortcut, IconPoint>>(storedIconPositions);
  const [draggingIcon, setDraggingIcon] = useState<DeskShortcut | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [runOpen, setRunOpen] = useState(false);
  const [runValue, setRunValue] = useState('');
  const [runError, setRunError] = useState('');
  const [powerOpen, setPowerOpen] = useState(false);
  const [poweredOff, setPoweredOff] = useState(false);
  const [balloon, setBalloon] = useState(true);
  const [desktopHidden, setDesktopHidden] = useState<WindowId[] | null>(null);
  const [switcher, setSwitcher] = useState<WindowId[] | null>(null);
  const [switchIndex, setSwitchIndex] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [doomOn, setDoomOn] = useState(false);
  const doomRef = useRef(false);
  const startOpenRef = useRef(false);
  doomRef.current = doomOn;
  startOpenRef.current = startOpen;
  const drag = useRef<{ id: WindowId; dx: number; dy: number } | null>(null);
  const iconDrag = useRef<{ id: DeskShortcut; dx: number; dy: number; moved: boolean } | null>(null);
  const skipIconClick = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const extraStageRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef(0);
  const saverRef = useRef(saver);
  saverRef.current = saver;

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => () => stopAmbientMusic(), []);

  const toggleMusic = () => {
    if (musicOn) {
      stopAmbientMusic();
      setMusicOn(false);
      return;
    }
    void startAmbientMusic().then(() => setMusicOn(true));
  };

  useEffect(() => {
    try {
      localStorage.setItem('windows-cv-theme', theme);
    } catch {
      /* private mode can block storage */
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('windows-cv-saver', saver);
    } catch {
      /* private mode can block storage */
    }
  }, [saver]);

  useEffect(() => {
    try {
      localStorage.setItem('windows-cv-icons', JSON.stringify(iconPos));
    } catch {
      /* private mode can block storage */
    }
  }, [iconPos]);

  useEffect(() => {
    const onResize = () => {
      setIconPos((current) => {
        const next = { ...current };
        for (const id of DESK_SHORTCUTS) next[id] = clampIcon(current[id], window.innerWidth, window.innerHeight);
        return next;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const hide = window.setTimeout(() => setBalloon(false), 8000);
    return () => window.clearTimeout(hide);
  }, []);

  useEffect(() => {
    const onResize = () => {
      setWindows((list) => list.map((item) => clampWindow(item, window.innerWidth, window.innerHeight)));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!startOpen && !menu) return;
    const close = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('.start-menu, .start-btn, .desk-menu')) return;
      setStartOpen(false);
      setMenu(null);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [startOpen, menu]);

  const bumpIdle = useCallback(() => {
    window.clearTimeout(idleTimer.current);
    if (saverRef.current === 'none') return;
    idleTimer.current = window.setTimeout(() => setSaverOn(true), 45000);
  }, []);

  useEffect(() => {
    bumpIdle();
    const onActivity = () => bumpIdle();
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('pointermove', onActivity);
    window.addEventListener('wheel', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);
    return () => {
      window.clearTimeout(idleTimer.current);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('pointermove', onActivity);
      window.removeEventListener('wheel', onActivity);
      window.removeEventListener('keydown', onActivity);
    };
  }, [bumpIdle, saver]);

  const raiseWindow = (list: DeskWindow[], id: WindowId) => {
    const top = Math.max(0, ...list.map((item) => item.z)) + 1;
    const raised = list.map((item) => (item.id === id ? { ...item, z: top, minimized: false, open: true } : item));
    if (top <= 22) return raised;
    const order = [...raised].sort((a, b) => a.z - b.z);
    const rank = new Map(order.map((item, index) => [item.id, index + 1]));
    return raised.map((item) => ({ ...item, z: rank.get(item.id) ?? item.z }));
  };

  const exitDoom = useCallback(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    setDoomOn(false);
    setSaverOn(false);
    setStartOpen(false);
  }, []);

  const launchDoom = useCallback(() => {
    setSaverOn(false);
    setDoomOn(true);
    setStartOpen(false);
    setMenu(null);
    setRunOpen(false);
    setPowerOpen(false);
  }, []);

  const focusWindow = useCallback((id: WindowId) => {
    if (document.pointerLockElement) document.exitPointerLock();
    setDoomOn(false);
    setWindows((list) => raiseWindow(list, id));
    setStartOpen(false);
    setMenu(null);
    setSelectedIcon(id);
    if (window.matchMedia('(max-width: 980px)').matches) {
      window.requestAnimationFrame(() => {
        document.getElementById(`mobile-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);

  const openWindow = useCallback(
    (id: WindowId) => {
      focusWindow(id);
    },
    [focusWindow],
  );

  const closeWindow = (id: WindowId) => {
    setWindows((list) => list.map((item) => (item.id === id ? { ...item, open: false, maximized: false } : item)));
  };

  const minimizeWindow = (id: WindowId) => {
    setWindows((list) => list.map((item) => (item.id === id ? { ...item, minimized: true } : item)));
  };

  const toggleMaximize = (id: WindowId) => {
    setWindows((list) => raiseWindow(list, id).map((item) => (item.id === id ? { ...item, maximized: !item.maximized } : item)));
  };

  const showDesktop = () => {
    if (doomOn) {
      exitDoom();
      return;
    }
    if (desktopHidden) {
      const restore = new Set(desktopHidden);
      setWindows((list) => list.map((item) => (restore.has(item.id) ? { ...item, minimized: false } : item)));
      setDesktopHidden(null);
      return;
    }
    const visible = windows.filter((item) => item.open && !item.minimized).map((item) => item.id);
    setDesktopHidden(visible);
    setWindows((list) => list.map((item) => (item.open ? { ...item, minimized: true } : item)));
  };

  const stageFor = (id: WindowId) => (EXTRA_IDS.has(id) ? extraStageRef.current : stageRef.current);

  const onTitlePointerDown = (id: WindowId, event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    const current = windows.find((item) => item.id === id);
    if (!current) return;
    focusWindow(id);
    if (current.maximized) return;
    const stage = stageFor(id)?.getBoundingClientRect();
    const originX = stage?.left ?? 0;
    const originY = stage?.top ?? 0;
    drag.current = { id, dx: event.clientX - originX - current.x, dy: event.clientY - originY - current.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onTitlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const { id, dx, dy } = drag.current;
    const stage = stageFor(id)?.getBoundingClientRect();
    const originX = stage?.left ?? 0;
    const originY = stage?.top ?? 0;
    const current = windows.find((item) => item.id === id);
    const maxX = Math.max(0, (stage?.width ?? window.innerWidth) - 96);
    const maxY = Math.max(0, (stage?.height ?? window.innerHeight) - 36);
    const x = Math.min(maxX, Math.max(0, event.clientX - originX - dx));
    const y = Math.min(maxY, Math.max(0, event.clientY - originY - dy));
    setWindows((list) => list.map((item) => (item.id === id ? { ...item, x, y, w: current?.w ?? item.w } : item)));
  };

  const onTitlePointerUp = () => {
    drag.current = null;
  };

  const openShortcut = (id: DeskShortcut) => {
    if (skipIconClick.current) {
      skipIconClick.current = false;
      return;
    }
    if (id === 'doom') launchDoom();
    else openWindow(id);
  };

  const onIconPointerDown = (id: DeskShortcut, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    setSelectedIcon(id);
    setMenu(null);
    const point = iconPos[id];
    iconDrag.current = { id, dx: event.clientX - point.x, dy: event.clientY - point.y, moved: false };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* some environments reject capture for this pointer */
    }
  };

  const onIconPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = iconDrag.current;
    if (!current) return;
    const next = clampIcon(
      { x: event.clientX - current.dx, y: event.clientY - current.dy },
      window.innerWidth,
      window.innerHeight,
    );
    if (!current.moved && Math.hypot(next.x - iconPos[current.id].x, next.y - iconPos[current.id].y) < 4) return;
    current.moved = true;
    setDraggingIcon(current.id);
    setIconPos((positions) => ({ ...positions, [current.id]: next }));
  };

  const onIconPointerUp = () => {
    const current = iconDrag.current;
    iconDrag.current = null;
    setDraggingIcon(null);
    if (!current?.moved) return;
    skipIconClick.current = true;
    setIconOrder((order) => [...order.filter((id) => id !== current.id), current.id]);
    setIconPos((positions) => ({
      ...positions,
      [current.id]: snapIcon(positions[current.id], window.innerWidth, window.innerHeight),
    }));
  };

  const runCommand = (raw: string) => {
    const command = raw.trim().toLowerCase();
    const aliases: Record<string, WindowId> = {
      about: 'about',
      experience: 'experience',
      github: 'github',
      skills: 'skills',
      matcher: 'matcher',
      vacancy: 'matcher',
      contact: 'contact',
      recommendations: 'recommendations',
      recs: 'recommendations',
      computer: 'computer',
      explorer: 'computer',
      npm: 'computer',
      notepad: 'notepad',
      minesweeper: 'minesweeper',
      display: 'display',
      properties: 'display',
    };
    if (command === 'classic') {
      window.location.href = import.meta.env.BASE_URL;
      return true;
    }
    if (command === 'doom') {
      launchDoom();
      return true;
    }
    const id = aliases[command];
    if (!id) return false;
    openWindow(id);
    return true;
  };

  const submitRun = () => {
    if (runCommand(runValue)) {
      setRunOpen(false);
      setRunError('');
      return;
    }
    setRunError(`Cannot find '${runValue}'. Try github, npm, matcher, notepad, doom.`);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey && event.key === 'Tab') {
        event.preventDefault();
        const open = windows
          .filter((item) => item.open)
          .sort((a, b) => b.z - a.z)
          .map((item) => item.id);
        if (!open.length) return;
        setSwitcher((current) => {
          const order = current ?? open;
          const step = event.shiftKey ? -1 : 1;
          setSwitchIndex((index) => (index + step + order.length) % order.length);
          return order;
        });
      }
      if (event.ctrlKey && event.altKey && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        setRunOpen(true);
        setStartOpen(false);
      }
      if (event.key === 'Escape') {
        const menuWasOpen = startOpenRef.current;
        setStartOpen(false);
        setMenu(null);
        setRunOpen(false);
        setPowerOpen(false);
        setSwitcher(null);
        setBalloon(false);
        if (!menuWasOpen && doomRef.current && !document.pointerLockElement) exitDoom();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key !== 'Alt' || !switcher) return;
      const id = switcher[switchIndex];
      if (id) openWindow(id);
      setSwitcher(null);
      setSwitchIndex(0);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [exitDoom, openWindow, switchIndex, switcher, windows]);

  const runMatch = () => {
    setMatch(analyzeVacancy(vacancy));
  };

  const printResume = (mode: 'full' | 'tailored') => {
    if (mode === 'tailored' && !vacancy.trim()) return;
    const result = mode === 'tailored' ? analyzeVacancy(vacancy) : (match ?? analyzeVacancy(vacancy));
    setMatch(result);
    setPrintMode(mode);
    const previous = document.title;
    document.title = `${profile.name} - ${mode === 'tailored' ? 'Tailored' : 'Full'} Resume`;
    const restore = () => {
      document.title = previous;
      setPrintMode(null);
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.setTimeout(() => window.print(), 50);
  };

  const tailored = useMemo(
    () => tailorResume(printMode === 'tailored' ? (match ?? analyzeVacancy(vacancy)) : analyzeVacancy(''), printMode === 'tailored'),
    [match, vacancy, printMode],
  );

  const selectedExperience = resumeData.experience.find((entry) => entry.company === activeCompany) ?? resumeData.experience[0];
  const openWindows = windows.filter((item) => item.open);
  const visibleWindows = openWindows.filter((item) => !item.minimized);
  const activeId = visibleWindows.reduce<WindowId | null>((best, item) => {
    if (!best) return item.id;
    const current = visibleWindows.find((entry) => entry.id === best);
    return !current || item.z >= current.z ? item.id : best;
  }, null);
  const timeLabel = clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const renderWindow = (item: DeskWindow) => (
      <section
        key={item.id}
        hidden={item.minimized}
        className={`xp-window${item.id === activeId ? ' is-active' : ''}${item.maximized ? ' is-maximized' : ''}`}
        style={
          item.maximized
            ? { left: 0, top: 0, width: '100%', height: '100%', zIndex: item.z }
            : { left: item.x, top: item.y, width: item.w, height: item.h, zIndex: item.z }
        }
        onMouseDown={(event) => {
          event.stopPropagation();
          focusWindow(item.id);
        }}
      >
        <div
          className="xp-title"
          onPointerDown={(event) => onTitlePointerDown(item.id, event)}
          onPointerMove={onTitlePointerMove}
          onPointerUp={onTitlePointerUp}
          onDoubleClick={() => toggleMaximize(item.id)}
        >
          <span className="xp-title-icon">
            <DesktopIcon id={item.id} />
          </span>
          <span>{item.title}</span>
          <div className="xp-controls">
            <button type="button" aria-label={`Minimize ${item.title}`} onClick={() => minimizeWindow(item.id)}>
              <CaptionIcon kind="min" />
            </button>
            <button
              type="button"
              aria-label={`${item.maximized ? 'Restore' : 'Maximize'} ${item.title}`}
              onClick={() => toggleMaximize(item.id)}
            >
              <CaptionIcon kind={item.maximized ? 'restore' : 'max'} />
            </button>
            <button type="button" className="is-close" aria-label={`Close ${item.title}`} onClick={() => closeWindow(item.id)}>
              <CaptionIcon kind="close" />
            </button>
          </div>
        </div>
        <div className="xp-body">
          {item.id === 'about' && (
            <div className="panel">
              <h2>{profile.name}</h2>
              <p className="panel-role">{resumeData.title}</p>
              {resumeData.about.map((para) => (
                <p key={para} className="panel-lead">{para}</p>
              ))}
              <p>
                {profile.location} · {resumeData.experience.length} companies · {resumeData.languages.map((lang) => lang.name).join(' / ')}
              </p>
              <p>
                Education: {resumeData.education.degree}, {resumeData.education.period}
              </p>
            </div>
          )}

          {item.id === 'experience' && selectedExperience && (
            <div className="split">
              <ul className="split-nav">
                {resumeData.experience.map((entry) => (
                  <li key={entry.company}>
                    <button
                      type="button"
                      className={entry.company === selectedExperience.company ? 'is-active' : ''}
                      onClick={() => setActiveCompany(entry.company)}
                    >
                      {entry.company}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="split-main">
                {selectedExperience.url ? (
                  <a href={selectedExperience.url} target="_blank" rel="noopener noreferrer">
                    {selectedExperience.company}
                  </a>
                ) : (
                  <strong>{selectedExperience.company}</strong>
                )}
                {selectedExperience.roles.map((role) => (
                  <article key={role.title + role.period}>
                    <header>
                      <h2>{role.title}</h2>
                      <time>{role.period}</time>
                    </header>
                    <ul>
                      {role.highlights.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          )}

          {item.id === 'github' && (
            <div className="panel">
              <h2>Live products</h2>
              <ul className="product-list">
                {deskProducts.map((product) => (
                  <li key={product.id}>
                    <a href={product.url} target="_blank" rel="noopener noreferrer">
                      {product.name}
                    </a>
                    <p>{product.blurb}</p>
                    <small>{product.stack.join(' · ')}</small>
                  </li>
                ))}
              </ul>
              <h2>Code examples</h2>
              <p className="repo-note">Often personal projects. Open these when a vacancy asks for a code sample.</p>
              <ul className="repo-list">
                {deskRepos.map((repo) => (
                  <li key={repo.name}>
                    <a href={repo.url} target="_blank" rel="noopener noreferrer">
                      {repo.name}
                    </a>
                    <span>{repo.language}</span>
                    {repo.personal ? <span className="repo-tag">personal</span> : null}
                    <p>{repo.blurb}</p>
                  </li>
                ))}
              </ul>
              <h2>
                <a href="https://www.npmjs.com/~garageinc" target="_blank" rel="noopener noreferrer">
                  npm — garageinc
                </a>
              </h2>
              <ul className="repo-list">
                {deskPackages.map((pkg) => (
                  <li key={pkg.name}>
                    <a href={pkg.url} target="_blank" rel="noopener noreferrer">
                      {pkg.name}
                    </a>
                    <span>{pkg.version}</span>
                    <p>{pkg.blurb}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {item.id === 'skills' && (
            <div className="panel skills-panel">
              {resumeData.skills.map((group) => (
                <section key={group.category}>
                  <h2>{group.category}</h2>
                  <p>{group.skills.join('  ·  ')}</p>
                </section>
              ))}
            </div>
          )}

          {item.id === 'contact' && (
            <div className="panel contact-panel">
              <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
              <a href={profile.contact.telegram} target="_blank" rel="noopener noreferrer">
                {profile.contact.telegram.replace('https://', '')}
              </a>
              <a href={profile.contact.linkedin} target="_blank" rel="noopener noreferrer">
                {profile.contact.linkedin.replace('https://www.', '')}
              </a>
              <a href={profile.contact.github} target="_blank" rel="noopener noreferrer">
                {profile.contact.github.replace('https://', '')}
              </a>
            </div>
          )}

          {item.id === 'recommendations' && (
            <div className="panel recommendations-panel">
              <p className="repo-note">
                LinkedIn recommendations from colleagues.{' '}
                <a href={resumeData.recommendationsSource} target="_blank" rel="noopener noreferrer">
                  Open on LinkedIn
                </a>
              </p>
              {resumeData.recommendations.map((rec) => (
                <article key={rec.name} className="rec-card">
                  {rec.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                  <p className="rec-by">
                    <a href={rec.linkedin} target="_blank" rel="noopener noreferrer">
                      {rec.name}
                    </a>
                    <span>{rec.title}</span>
                    <span>
                      {rec.date}. {rec.relationship}.
                    </span>
                  </p>
                </article>
              ))}
            </div>
          )}

          {item.id === 'matcher' && (
            <div className="panel matcher-panel">
              <label htmlFor="vacancy">Paste vacancy requirements</label>
              <textarea
                id="vacancy"
                value={vacancy}
                onChange={(event) => {
                  setVacancy(event.target.value);
                  setMatch(null);
                }}
                placeholder="Staff backend, Go, Rust, Solana indexers, trading systems..."
                rows={6}
              />
              <div className="matcher-actions">
                <button type="button" onClick={runMatch} disabled={!vacancy.trim()}>
                  Check match
                </button>
                <button type="button" onClick={() => printResume('tailored')} disabled={!vacancy.trim()}>
                  Download tailored
                </button>
                <button type="button" onClick={() => printResume('full')}>
                  Download full
                </button>
              </div>
              {match && (
                <div className="match-result" aria-live="polite">
                  <div className="match-score">
                    <span>Match</span>
                    <strong>{match.score}</strong>
                    <div className="match-bar" aria-hidden="true">
                      <i style={{ width: `${match.score}%` }} />
                    </div>
                  </div>
                  <p>
                    Skills hit: {match.matchedSkills.join(', ') || 'none recognized'}
                    {match.missingSkills.length ? ` · gaps: ${match.missingSkills.join(', ')}` : ''}
                  </p>
                  <ol>
                    {match.rankedFacts
                      .filter((fact) => fact.company !== 'Summary' && fact.score > 0)
                      .slice(0, 5)
                      .map((fact) => (
                        <li key={fact.id}>
                          <b>{fact.company}</b> — {fact.text}
                        </li>
                      ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          {item.id === 'computer' && <ExplorerPanel />}
          {item.id === 'notepad' && (
            <textarea className="notepad" value={note} onChange={(event) => setNote(event.target.value)} aria-label="Resume text" />
          )}
          {item.id === 'minesweeper' && <Minesweeper />}
          {item.id === 'display' && (
            <DisplayPanel
              theme={theme}
              saver={saver}
              onTheme={setTheme}
              onSaver={setSaver}
              onPreview={() => {
                if (saver !== 'none') setSaverOn(true);
              }}
            />
          )}
        </div>
        <footer className="xp-status">
          {item.id === 'matcher'
            ? 'BM25 ranks resume facts against the vacancy and compresses the tailored PDF.'
            : item.id === 'minesweeper'
              ? 'Open a cell, or place a flag.'
              : (
                <a href={`${import.meta.env.BASE_URL}`}>The classic CV is on the main page</a>
              )}
        </footer>
      </section>
    );

  return (
    <div
      className={`desk${refreshing ? ' is-refreshing' : ''}`}
      data-theme={theme}
      onMouseDown={() => setSelectedIcon(null)}
      onContextMenu={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest('.xp-window, .taskbar, .start-menu, .paper-assistant, .mobile-stack')) return;
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY });
        setStartOpen(false);
      }}
    >
      <div className="wallpaper" aria-hidden="true" style={{ backgroundImage: `url(${wallpaperUrl})` }} />
      <WallpaperMotion />
      <h1 className="sr-only">{profile.name} — Windows CV</h1>

      <nav className="desk-icons no-print" aria-label="Desktop shortcuts">
        {iconOrder.map((id) => (
          <button
            key={id}
            type="button"
            className={`desk-icon${selectedIcon === id ? ' is-selected' : ''}${draggingIcon === id ? ' is-dragging' : ''}`}
            style={{ left: iconPos[id].x, top: iconPos[id].y }}
            onPointerDown={(event) => onIconPointerDown(id, event)}
            onPointerMove={onIconPointerMove}
            onPointerUp={onIconPointerUp}
            onPointerCancel={onIconPointerUp}
            onClick={() => openShortcut(id)}
            onDoubleClick={() => openShortcut(id)}
          >
            <span className="desk-icon-glyph">{id === 'doom' ? <DoomIcon /> : <DesktopIcon id={id} />}</span>
            <span>{shortcutLabel(id)}</span>
          </button>
        ))}
      </nav>

      <div className="desk-stage no-print" ref={stageRef}>
        {openWindows.filter((item) => !EXTRA_IDS.has(item.id)).map(renderWindow)}
      </div>
      <div className="extra-stage no-print" ref={extraStageRef}>
        {openWindows.filter((item) => EXTRA_IDS.has(item.id)).map(renderWindow)}
      </div>

      {menu && (
        <div className="desk-menu no-print" style={{ left: menu.x, top: menu.y }} role="menu">
          <button
            type="button"
            onClick={() => {
              setIconOrder((order) => {
                const next = [...order].sort((a, b) => shortcutLabel(a).localeCompare(shortcutLabel(b)));
                setIconPos(defaultIconPositions(next));
                return next;
              });
              setMenu(null);
            }}
          >
            Arrange Icons by Name
          </button>
          <button
            type="button"
            onClick={() => {
              setIconOrder([...DESK_SHORTCUTS]);
              setIconPos(defaultIconPositions());
              setMenu(null);
            }}
          >
            Restore Icon Order
          </button>
          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              setMenu(null);
              window.setTimeout(() => setRefreshing(false), 180);
            }}
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setMenu(null);
              openWindow('display');
            }}
          >
            Properties
          </button>
        </div>
      )}

      <div className="mobile-stack no-print">
        <nav className="mobile-games" aria-label="Games">
          <button type="button" className="desk-icon" onClick={() => openWindow('minesweeper')}>
            <span className="desk-icon-glyph">
              <DesktopIcon id="minesweeper" />
            </span>
            <span>Minesweeper</span>
          </button>
          <button type="button" className="desk-icon" onClick={launchDoom}>
            <span className="desk-icon-glyph">
              <DoomIcon />
            </span>
            <span>Doom</span>
          </button>
        </nav>
        <section id="mobile-about">
          <h2>About Me</h2>
          {resumeData.about.map((para) => (
            <p key={para}>{para}</p>
          ))}
        </section>
        <section id="mobile-experience">
          <h2>Experience</h2>
          {resumeData.experience.map((entry) => (
            <article key={entry.company}>
              <h3>
                {entry.url ? (
                  <a href={entry.url} target="_blank" rel="noopener noreferrer">
                    {entry.company}
                  </a>
                ) : (
                  entry.company
                )}
              </h3>
              {entry.roles.map((role) => (
                <div key={role.title}>
                  <p>
                    {role.title} · {role.period}
                  </p>
                  <ul>
                    {role.highlights.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </article>
          ))}
        </section>
        <section id="mobile-github">
          <h2>GitHub</h2>
          <h3>Live products</h3>
          <ul className="product-list">
            {deskProducts.map((product) => (
              <li key={product.id}>
                <a href={product.url} target="_blank" rel="noopener noreferrer">
                  {product.name}
                </a>
                <p>{product.blurb}</p>
                <small>{product.stack.join(' · ')}</small>
              </li>
            ))}
          </ul>
          <h3>Code examples</h3>
          <p className="repo-note">Often personal projects. Open these when a vacancy asks for a code sample.</p>
          <ul className="repo-list">
            {deskRepos.map((repo) => (
              <li key={repo.name}>
                <a href={repo.url} target="_blank" rel="noopener noreferrer">
                  {repo.name}
                </a>
                <span>{repo.language}</span>
                {repo.personal ? <span className="repo-tag">personal</span> : null}
                <p>{repo.blurb}</p>
              </li>
            ))}
          </ul>
          <h3>
            <a href="https://www.npmjs.com/~garageinc" target="_blank" rel="noopener noreferrer">
              npm — garageinc
            </a>
          </h3>
          <ul className="repo-list">
            {deskPackages.map((pkg) => (
              <li key={pkg.name}>
                <a href={pkg.url} target="_blank" rel="noopener noreferrer">
                  {pkg.name}
                </a>
                <span>{pkg.version}</span>
                <p>{pkg.blurb}</p>
              </li>
            ))}
          </ul>
        </section>
        <section id="mobile-skills" className="skills-panel">
          <h2>Skills</h2>
          {resumeData.skills.map((group) => (
            <article key={group.category}>
              <h3>{group.category}</h3>
              <p>{group.skills.join('  ·  ')}</p>
            </article>
          ))}
        </section>
        <section id="mobile-matcher" className="matcher-panel">
          <h2>Vacancy Matcher</h2>
          <label htmlFor="vacancy-mobile">Paste vacancy requirements</label>
          <textarea
            id="vacancy-mobile"
            value={vacancy}
            onChange={(event) => {
              setVacancy(event.target.value);
              setMatch(null);
            }}
            placeholder="Paste vacancy requirements"
            rows={5}
          />
          <div className="matcher-actions">
            <button type="button" onClick={runMatch} disabled={!vacancy.trim()}>
              Check match
            </button>
            <button type="button" onClick={() => printResume('tailored')} disabled={!vacancy.trim()}>
              Download tailored
            </button>
            <button type="button" onClick={() => printResume('full')}>
              Download full
            </button>
          </div>
          {match && (
            <div className="match-result" aria-live="polite">
              <p>
                Match {match.score}. Skills: {match.matchedSkills.join(', ') || '—'}
                {match.missingSkills.length ? ` · gaps: ${match.missingSkills.join(', ')}` : ''}
              </p>
              <ol>
                {match.rankedFacts
                  .filter((fact) => fact.company !== 'Summary' && fact.score > 0)
                  .slice(0, 5)
                  .map((fact) => (
                    <li key={fact.id}>
                      <b>{fact.company}</b> — {fact.text}
                    </li>
                  ))}
              </ol>
            </div>
          )}
        </section>
        <section id="mobile-recommendations" className="recommendations-panel">
          <h2>Recommendations</h2>
          <p className="repo-note">
            LinkedIn recommendations from colleagues.{' '}
            <a href={resumeData.recommendationsSource} target="_blank" rel="noopener noreferrer">
              Open on LinkedIn
            </a>
          </p>
          {resumeData.recommendations.map((rec) => (
            <article key={rec.name} className="rec-card">
              {rec.paragraphs.map((para) => (
                <p key={para}>{para}</p>
              ))}
              <p className="rec-by">
                <a href={rec.linkedin} target="_blank" rel="noopener noreferrer">
                  {rec.name}
                </a>
                <span>{rec.title}</span>
                <span>
                  {rec.date}. {rec.relationship}.
                </span>
              </p>
            </article>
          ))}
        </section>
        <section id="mobile-contact" className="contact-panel">
          <h2>Contact</h2>
          <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
          <a href={profile.contact.telegram} target="_blank" rel="noopener noreferrer">
            {profile.contact.telegram.replace('https://', '')}
          </a>
          <a href={profile.contact.linkedin} target="_blank" rel="noopener noreferrer">
            {profile.contact.linkedin.replace('https://www.', '')}
          </a>
          <a href={profile.contact.github} target="_blank" rel="noopener noreferrer">
            {profile.contact.github.replace('https://', '')}
          </a>
        </section>
      </div>

      <footer className="taskbar no-print">
        <button type="button" className="start-btn" aria-label="Start" onClick={() => setStartOpen((value) => !value)}>
          <span className="start-flag" aria-hidden="true" />
          start
        </button>
        <button type="button" className="show-desk" aria-label="Show desktop" onClick={showDesktop}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <rect x="2.5" y="3" width="11" height="8" rx="1" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M5 13h6" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
        {startOpen && (
          <div className="start-menu" role="menu">
            <div className="start-user">
              <span className="start-avatar" aria-hidden="true">
                RF
              </span>
              <strong>{profile.name}</strong>
            </div>
            <div className="start-body">
              <div className="start-apps">
                {DESKTOP_ORDER.map((id) => (
                  <button key={id} type="button" onClick={() => openWindow(id)}>
                    <DesktopIcon id={id} />
                    {WINDOW_META[id].label}
                  </button>
                ))}
                <button type="button" onClick={() => openWindow('notepad')}>
                  <DesktopIcon id="notepad" />
                  Notepad
                </button>
                <button type="button" onClick={() => openWindow('minesweeper')}>
                  <DesktopIcon id="minesweeper" />
                  Minesweeper
                </button>
                <button type="button" onClick={launchDoom}>
                  <DoomIcon />
                  Doom
                </button>
              </div>
              <div className="start-places">
                <a href={`${import.meta.env.BASE_URL}`}>Classic CV</a>
                <a href={`${import.meta.env.BASE_URL}man/`}>Man-page CV</a>
                <button type="button" onClick={launchDoom}>
                  Doom
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunOpen(true);
                    setStartOpen(false);
                  }}
                >
                  Run...
                </button>
                <button type="button" onClick={() => openWindow('display')}>
                  Display Properties
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (saver !== 'none') setSaverOn(true);
                    setStartOpen(false);
                  }}
                >
                  Screen Saver
                </button>
                <button type="button" onClick={() => printResume('full')}>
                  Print full resume
                </button>
                <button
                  type="button"
                  className="start-power"
                  onClick={() => {
                    setPowerOpen(true);
                    setStartOpen(false);
                  }}
                >
                  Turn Off Computer
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="task-buttons">
          {doomOn && (
            <button type="button" className="is-active" onClick={exitDoom}>
              Doom
            </button>
          )}
          {openWindows.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${item.minimized ? 'is-min' : ''}${item.id === activeId ? ' is-active' : ''}`}
              onClick={() => (item.minimized || item.id !== activeId ? openWindow(item.id) : minimizeWindow(item.id))}
            >
              {item.title}
            </button>
          ))}
        </div>
        <div className="task-tray">
          <span className="tray-net" title="Network connected" aria-hidden="true">
            <svg viewBox="0 0 16 16">
              <rect x="1.5" y="2.5" width="6" height="5" rx="0.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <rect x="8.5" y="8.5" width="6" height="5" rx="0.6" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <path d="M7.5 5h2.2v4.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </span>
          <button
            type="button"
            className={`tray-volume${musicOn ? ' is-on' : ''}`}
            aria-pressed={musicOn}
            aria-label={musicOn ? 'Turn music off' : 'Turn music on'}
            title={musicOn ? 'Turn music off' : 'Turn music on'}
            onClick={toggleMusic}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 6.2h2.2L8 3.8v8.4L5.2 9.8H3z" fill="currentColor" />
              {musicOn ? (
                <path d="M10 6.2c.8.7.8 2.9 0 3.6M11.6 4.8c1.5 1.3 1.5 5.1 0 6.4" fill="none" stroke="currentColor" strokeWidth="1.2" />
              ) : (
                <path d="M10.2 6.2l3.4 3.6M13.6 6.2l-3.4 3.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
              )}
            </svg>
          </button>
          <time className="task-clock">{timeLabel}</time>
        </div>
      </footer>

      {balloon && (
        <div className="tray-balloon no-print" role="status">
          <button type="button" aria-label="Close notification" onClick={() => setBalloon(false)}>
            ×
          </button>
          <strong>Classic CV</strong>
          <p>
            The classic CV is on the <a href={`${import.meta.env.BASE_URL}`}>main page</a>.
          </p>
        </div>
      )}

      {runOpen && (
        <div className="modal-shade no-print">
          <form
            className="xp-dialog"
            onSubmit={(event) => {
              event.preventDefault();
              submitRun();
            }}
          >
            <div className="xp-title">
              <span>Run</span>
              <div className="xp-controls">
                <button type="button" className="is-close" aria-label="Close Run" onClick={() => setRunOpen(false)}>
                  <CaptionIcon kind="close" />
                </button>
              </div>
            </div>
            <div className="dialog-body">
              <p>Type a program name: github, npm, matcher, notepad, minesweeper.</p>
              <label>
                Open:
                <input value={runValue} onChange={(event) => setRunValue(event.target.value)} autoFocus />
              </label>
              {runError && <p className="dialog-error">{runError}</p>}
              <div className="dialog-actions">
                <button type="submit">OK</button>
                <button type="button" onClick={() => setRunOpen(false)}>
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {powerOpen && (
        <div className="modal-shade no-print">
          <div className="power-dialog" role="dialog" aria-label="Turn off computer">
            <p>Turn off computer</p>
            <div className="power-actions">
              <button
                type="button"
                onClick={() => {
                  setPowerOpen(false);
                  if (saver !== 'none') setSaverOn(true);
                }}
              >
                Stand By
              </button>
              <button
                type="button"
                onClick={() => {
                  setPowerOpen(false);
                  stopAmbientMusic();
                  setMusicOn(false);
                  setPoweredOff(true);
                }}
              >
                Turn Off
              </button>
              <button type="button" onClick={() => window.location.reload()}>
                Restart
              </button>
            </div>
            <button type="button" className="power-cancel" onClick={() => setPowerOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {switcher && (
        <div className="alt-tab no-print">
          {switcher.map((id, index) => (
            <span key={id} className={index === switchIndex ? 'is-active' : ''}>
              <DesktopIcon id={id} />
              {WINDOW_META[id].label}
            </span>
          ))}
        </div>
      )}

      {doomOn ? (
        <Suspense fallback={<div className="arena is-embedded" aria-busy="true" />}>
          <DoomApp profile={profile} embedded onExit={exitDoom} />
        </Suspense>
      ) : null}

      {saverOn && saver !== 'none' && !doomOn && <Screensaver kind={saver} onExit={() => setSaverOn(false)} />}

      {poweredOff && (
        <div className="power-off no-print">
          <p>It is safe to close this tab.</p>
          <button type="button" onClick={() => setPoweredOff(false)}>
            Return to desktop
          </button>
        </div>
      )}

      <article className="print-sheet">
          <h1>{profile.name}</h1>
          <p>{resumeData.title}</p>
          <p>
            {profile.contact.email} · {profile.location} · {profile.contact.github.replace('https://', '')}
          </p>
          {printMode === 'tailored' && match && <p>Vacancy match: {match.score}/100</p>}
          <h2>Summary</h2>
          {tailored.summary.map((para) => (
            <p key={para}>{para}</p>
          ))}
          <h2>Skills</h2>
          <p>{tailored.skills.join(', ')}</p>
          <h2>Experience</h2>
          {tailored.companies.map((entry) => (
            <section key={entry.company}>
              <h3>{entry.company}</h3>
              {entry.roles.map((role) => (
                <div key={role.title + role.period}>
                  <p>
                    <b>{role.title}</b> · {role.period}
                  </p>
                  <ul>
                    {role.highlights.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
          <h2>Education</h2>
          <p>
            {resumeData.education.degree}, {resumeData.education.institution}, {resumeData.education.period}
          </p>
          <h2>Languages</h2>
          <p>{resumeData.languages.map((lang) => `${lang.name} — ${lang.level}`).join(' · ')}</p>
          {printMode !== 'tailored' && (
            <>
              <h2>Recommendations</h2>
              {resumeData.recommendations.map((rec) => (
                <section key={rec.name}>
                  <p>
                    <b>{rec.name}</b> · {rec.relationship}
                  </p>
                  {rec.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </section>
              ))}
            </>
          )}
        </article>
    </div>
  );
}

export default WindowsApp;
