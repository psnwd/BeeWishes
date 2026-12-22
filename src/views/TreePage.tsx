import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from '../lib/router';
import { AnimatePresence, motion } from 'framer-motion';
import { makeTreeGifts } from '../lib/giftLayout';
import type { PlacedGift } from '../lib/giftLayout';
import { TopBar } from '../components/TopBar';
import { SceneSkeleton } from '../components/SceneSkeleton';
import { CustomizePanel } from '../components/CustomizePanel';
import { MusicDock } from '../components/MusicDock';
import { ShareModal } from '../components/ShareModal';
import { AccessCodeModal } from '../components/AccessCodeModal';
import { HelpModal } from '../components/HelpModal';
import { LetterModal } from '../components/LetterModal';
import { LettersModal } from '../components/LettersModal';
import { useToast } from '../components/ui';
import { ClockIcon, GiftIcon, LockIcon, MailIcon, PencilIcon, ShareIcon, TreeMark, XIcon } from '../components/Icons';
import { useI18n, formatDate, formatShortDate } from '../lib/i18n';
import { useIsDesktop } from '../lib/hooks';
import { useSound } from '../lib/sound';
import { useSceneStore } from '../store/scene';
import { getThanks, getTree, openGift, sendThanks } from '../lib/api';
import { getFeatureCopy } from '../lib/features';
import { downloadBlob, generateThanksCard } from '../lib/shareCard';
import {
  getOpenedGifts,
  getOwnerKey,
  getSentGifts,
  markGiftOpened,
  saveOwnedTree,
} from '../lib/storage';
import { giftColorHex } from '../lib/catalog';
import { formatOwnerKey, timeUntil } from '../lib/codes';
import { applyNotFoundSeo, applyTreeSeo } from '../lib/seo';
import { localizedPath } from '../lib/routes';
import { resolveMusicTracks, useMusicLibrary } from '../lib/music';
import { DEFAULT_LOOK, type GiftData, type TreeResponse, type TreeLook } from '../types';
import { afterFirstPaint } from '../lib/idle';

const scenePromise = import('../three/Scene');
const Scene = lazy(() => scenePromise);
const GiftPanel = lazy(() => import('../components/GiftPanel').then((m) => ({ default: m.GiftPanel })));

function Countdown({ iso, now, occasion }: { iso: string; now: number; occasion?: string }) {
  const { t, locale } = useI18n();
  const fc = getFeatureCopy(locale);
  const time = timeUntil(iso, now);
  if (time.diff <= 0) {
    return (
      <div className="countdown countdown--open">
        <GiftIcon size={16} />
        <span>{t.tree.canOpen}</span>
      </div>
    );
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  const dayLabels: Record<string, string> = {
    es: 'días',
    pt: 'dias',
    fr: 'jours',
    de: 'Tage',
    it: 'giorni',
    ja: '日',
    zh: '天',
    ko: '일',
    hi: 'दिन',
    ru: 'дн.',
    tr: 'gün',
    vi: 'ngày',
    id: 'hari',
  };
  const hourLabels: Record<string, string> = {
    es: 'horas',
    pt: 'horas',
    fr: 'heures',
    de: 'Std',
    it: 'ore',
    ja: '時間',
    zh: '小时',
    ko: '시간',
    hi: 'घंटे',
    ru: 'ч.',
    tr: 'sa',
    vi: 'giờ',
    id: 'jam',
  };
  return (
    <div className="countdown">
      <div className="countdown__label">
        <ClockIcon size={14} />
        {t.tree.opensIn}
      </div>
      <div className="countdown__digits" aria-label={`${time.days} days ${time.hours} hours ${time.minutes} minutes ${time.seconds} seconds`}>
        {time.days > 0 && (
          <>
            <span className="countdown__unit">
              <strong key={`d-${time.days}`} className="countdown__num">{time.days}</strong>
              <em>{dayLabels[locale] || 'days'}</em>
            </span>
            <span className="countdown__sep" aria-hidden="true" />
          </>
        )}
        <span className="countdown__unit">
          <strong key={`h-${time.hours}`} className="countdown__num">{pad(time.hours)}</strong>
          <em>{hourLabels[locale] || 'hrs'}</em>
        </span>
        <span className="countdown__sep" aria-hidden="true" />
        <span className="countdown__unit">
          <strong key={`m-${time.minutes}`} className="countdown__num">{pad(time.minutes)}</strong>
          <em>min</em>
        </span>
        <span className="countdown__sep" aria-hidden="true" />
        <span className="countdown__unit countdown__unit--sec">
          <strong key={`s-${time.seconds}`} className="countdown__num">{pad(time.seconds)}</strong>
          <em>s</em>
        </span>
      </div>
      <div className="countdown__date">
        {occasion && occasion !== 'navidad'
          ? `${fc.occasions.opts[occasion as keyof typeof fc.occasions.opts]?.label ?? ''} · ${fc.occasions.opensLabel(formatDate(iso, locale, false))}`
          : t.letter.season(String(new Date(iso).getFullYear()))}
      </div>
    </div>
  );
}

export function TreePage() {
  const { id: rawId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const isDesktop = useIsDesktop();
  const { play, music: soundMusic } = useSound();
  const setPlaylist = soundMusic.setPlaylist;
  const { toast } = useToast();
  const setInsets = useSceneStore((s) => s.setInsets);
  const triggerBurst = useSceneStore((s) => s.triggerBurst);

  const id = (rawId || '').toLowerCase();
  const queryKey = searchParams.get('k') || '';
  // Legacy owner links may still carry ?k=. Remember it for this navigation even
  // after we strip it from the address bar, so the clean /a/<id> URL keeps working.
  const urlKeyRef = useRef(queryKey);
  urlKeyRef.current = queryKey;
  const [ownerKey, setOwnerKey] = useState<string>(() => queryKey || getOwnerKey(id));
  const [data, setData] = useState<TreeResponse | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'notfound' | 'error'>('loading');
  const [look, setLook] = useState<TreeLook | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [openedLocal, setOpenedLocal] = useState<Set<string>>(() => getOpenedGifts(id));
  const [giftOpen, setGiftOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [lettersOpen, setLettersOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeLetter, setActiveLetter] = useState<GiftData | null>(null);
  const [storyMode, setStoryMode] = useState(false);
  const [storyFinale, setStoryFinale] = useState(false);
  const [thanksNotes, setThanksNotes] = useState<{ giftId: string; from: string; message: string }[]>([]);
  const [dismissedThanks, setDismissedThanks] = useState<Set<string>>(new Set());
  const [newBanner, setNewBanner] = useState(false);
  const fc = getFeatureCopy(locale);
  const panelRef = useRef<HTMLElement | null>(null);
  const loadedOnce = useRef(false);
  const [sceneMounted, setSceneMounted] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  // The bundle is already preloading; mount the canvas as soon as the page has painted.
  useEffect(() => afterFirstPaint(() => setSceneMounted(true), 20, 180), []);

  // Reset when navigating between trees.
  useEffect(() => {
    const key = urlKeyRef.current || getOwnerKey(id);
    setOwnerKey(key);
    setOpenedLocal(getOpenedGifts(id));
    setData(null);
    setLook(null);
    setStatus('loading');
    loadedOnce.current = false;
  }, [id]);

  const refresh = useCallback(
    async (silent = false) => {
      try {
        const res = await getTree(id, ownerKey || undefined);
        setData(res);
        setLook((prev) => prev ?? res.tree.look);
        if (res.isOwner && ownerKey) {
          saveOwnedTree(id, formatOwnerKey(ownerKey), { name: res.tree.ownerName, at: res.tree.createdAt });
        }
        setStatus('ready');
        if (!silent) loadedOnce.current = true;
      } catch (err) {
        const st = (err as { status?: number }).status;
        if (st === 404) {
          setStatus('notfound');
        } else if (!silent) {
          setStatus('error');
        }
      }
    },
    [id, ownerKey],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Keep gifts fresh when the tab returns, plus a light periodic refresh.
  useEffect(() => {
    if (status !== 'ready') return;
    const onFocus = () => void refresh(true);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh(true);
    }, 45000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      window.clearInterval(interval);
    };
  }, [status, refresh]);

  // Ticking clock for the countdown and unlock transition.
  useEffect(() => {
    if (status !== 'ready') return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const tree = data?.tree ?? null;
  const isOwner = Boolean(data?.isOwner);
  const unlockMs = tree ? Date.parse(tree.unlockAt) : 0;
  const unlocked = Boolean(data?.unlocked) || (unlockMs > 0 && now >= unlockMs);

  // Keep <head> in sync on client-side navigation. Direct loads are already
  // server-rendered with the same values in server/seo.mjs.
  useEffect(() => {
    if (status === 'notfound') {
      applyNotFoundSeo(locale, true);
      return;
    }
    if (status !== 'ready' || !tree) return;
    let latest = Date.parse(tree.createdAt) || Date.now();
    for (const g of data?.gifts ?? []) {
      const at = Date.parse(g.createdAt || '');
      if (Number.isFinite(at) && at > latest) latest = at;
    }
    applyTreeSeo({
      id: tree.id,
      ownerName: tree.ownerName,
      createdAt: tree.createdAt,
      unlockAt: tree.unlockAt,
      lang: tree.lang,
      lastmod: new Date(latest).toISOString(),
      // Owner links that carry the secret access key stay out of search indexes.
      noindex: Boolean(queryKey),
    });
  }, [status, tree, data?.gifts, locale, queryKey]);

  // Fetch messages again the moment the tree unlocks for its owner.
  useEffect(() => {
    if (!isOwner || !unlocked || !data) return;
    if (data.gifts.some((g) => g.message === null || g.message === undefined)) {
      void refresh(true);
    }
  }, [isOwner, unlocked, data, refresh]);

  // New tree banner + strip legacy ?k= / ?nuevo=1 from the address bar.
  const stateNuevo = Boolean((location.state as { nuevo?: boolean } | null)?.nuevo);
  const legacyNuevo = searchParams.get('nuevo') === '1';
  const hasLegacyQuery = Boolean(queryKey) || legacyNuevo || stateNuevo;
  useEffect(() => {
    if (status !== 'ready') return;
    if (isOwner && tree && (legacyNuevo || stateNuevo)) setNewBanner(true);
    if (!hasLegacyQuery) return;
    const next = new URLSearchParams(searchParams);
    next.delete('k');
    next.delete('nuevo');
    const qs = next.toString();
    navigate(`/a/${id}${qs ? `?${qs}` : ''}`, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, isOwner, tree, id, hasLegacyQuery, legacyNuevo, stateNuevo]);

  const gifts = data?.gifts ?? [];
  const placed = useMemo(() => makeTreeGifts(gifts, isOwner), [gifts, isOwner]);
  const activeLook = look ?? tree?.look ?? DEFAULT_LOOK;

  // Background music chosen by the tree's maker: resolve ids to library tracks
  // and hand them to the sound system while this tree page is open.
  const musicKey = Array.isArray(tree?.music) ? tree.music.join(',') : '';
  const hasMusic = musicKey.length > 0;
  const { tracks: musicLibrary } = useMusicLibrary(hasMusic);
  const musicTracks = useMemo(
    () => resolveMusicTracks(hasMusic ? musicKey.split(',') : [], musicLibrary),
    [hasMusic, musicKey, musicLibrary],
  );
  useEffect(() => {
    setPlaylist(musicTracks);
  }, [musicTracks, setPlaylist]);
  useEffect(
    () => () => {
      setPlaylist([]);
    },
    [setPlaylist],
  );

  const openedSet = useMemo(() => {
    const set = new Set(openedLocal);
    gifts.forEach((g) => {
      if (g.opened) set.add(g.id);
    });
    return set;
  }, [openedLocal, gifts]);

  const readable = useMemo(() => (isOwner && unlocked ? gifts.filter((g) => Boolean(g.message)) : []), [isOwner, unlocked, gifts]);
  const letters = useMemo(() => readable.filter((g) => openedSet.has(g.id)), [readable, openedSet]);
  const unopened = useMemo(() => readable.filter((g) => !openedSet.has(g.id)), [readable, openedSet]);

  const link = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/a/${id}`;
  }, [id]);

  // Scene framing: make room for the floating info card and side panels.
  const sidePanelOpen = (giftOpen || customizeOpen) && isDesktop;
  const applyInsets = useCallback(() => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (isDesktop) {
      const left = Math.round(rect.right + 20);
      const right = sidePanelOpen ? 480 : 32;
      setInsets({ top: 82, left, bottom: 150, right });
    } else {
      setInsets({ top: 70, left: 4, right: 4, bottom: Math.round(Math.max(130, H - rect.top + 26)) });
    }
    void W;
  }, [isDesktop, sidePanelOpen, setInsets]);

  useLayoutEffect(() => {
    if (status !== 'ready') return;
    applyInsets();
    const ro = new ResizeObserver(() => applyInsets());
    if (panelRef.current) ro.observe(panelRef.current);
    window.addEventListener('resize', applyInsets);
    const timer = window.setTimeout(applyInsets, 300);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', applyInsets);
      window.clearTimeout(timer);
    };
  }, [status, applyInsets, gifts.length, unlocked, sidePanelOpen]);

  const openLetter = useCallback(
    (gift: GiftData, options?: { silent?: boolean }) => {
      if (!isOwner || !unlocked) {
        if (!isOwner) {
          toast(t.tree.lockedGift, { duration: 1800 });
          play('tap');
        } else {
          toast(t.letter.lockedBody(formatDate(tree?.unlockAt ?? '', locale)), { duration: 2400 });
          play('tap');
        }
        return;
      }
      if (!gift.message) {
        void refresh(true);
        return;
      }
      if (!openedSet.has(gift.id)) {
        markGiftOpened(id, gift.id);
        setOpenedLocal((prev) => new Set(prev).add(gift.id));
        setData((prev) => (prev ? { ...prev, gifts: prev.gifts.map((g) => (g.id === gift.id ? { ...g, opened: true } : g)) } : prev));
        void openGift(id, gift.id, ownerKey).catch(() => {});
      }
      if (!options?.silent) play('open');
      setActiveLetter(gift);
    },
    [isOwner, unlocked, openedSet, id, ownerKey, refresh, play, t, toast, tree?.unlockAt, locale],
  );

  const handleSelectGift = useCallback(
    (item: PlacedGift) => {
      const gift = gifts.find((g) => g.id === item.id);
      if (!gift) return;
      const beforeOpen = !openedSet.has(gift.id);
      if (isOwner && unlocked && gift.message && beforeOpen) {
        triggerBurst([item.position[0], item.position[1] + 0.35, item.position[2]], giftColorHex(gift.color));
      }
      openLetter(gift);
    },
    [gifts, openedSet, isOwner, unlocked, triggerBurst, openLetter],
  );

  const handleOpenNext = useCallback(() => {
    if (unopened.length > 0) openLetter(unopened[0]);
    else if (letters.length > 0) openLetter(letters[0], { silent: true });
  }, [unopened, letters, openLetter]);

  // Story mode: unwrap the tree gift by gift, leaving a closing card at the end.
  const handleOpenAll = useCallback(() => {
    if (!isOwner || !unlocked || readable.length === 0) return;
    play('tap');
    setStoryMode(true);
    setStoryFinale(false);
    if (unopened.length > 0) openLetter(unopened[0]);
  }, [isOwner, unlocked, readable.length, unopened, openLetter, play]);

  const handleLetterClose = useCallback(() => {
    setActiveLetter(null);
    setStoryMode(false);
    setStoryFinale(false);
  }, []);

  const handleStoryFinish = useCallback(() => {
    setStoryFinale(true);
    play('tap');
  }, [play]);

  const handleSendThanks = useCallback(
    async (gift: GiftData, message: string) => {
      try {
        const res = await sendThanks(id, gift.id, ownerKey, message);
        setData((prev) =>
          prev ? { ...prev, gifts: prev.gifts.map((g) => (g.id === gift.id ? { ...g, thanks: res.thanks } : g)) } : prev,
        );
        setActiveLetter((prev) => (prev && prev.id === gift.id ? { ...prev, thanks: res.thanks } : prev));
        toast(fc.thanks.sent, { tone: 'success' });
        play('success');
        return true;
      } catch {
        play('error');
        return false;
      }
    },
    [id, ownerKey, fc, toast, play],
  );

  const handleDownloadThanks = useCallback(
    async (gift: GiftData, message: string) => {
      try {
        const res = await generateThanksCard({ treeName: tree?.ownerName || '', fromName: gift.from || '', message });
        downloadBlob(res.blob, res.filename);
        play('success');
      } catch {
        play('error');
      }
    },
    [tree?.ownerName, play],
  );

  // Guests see a thank-you note on the tree if the owner replied to a gift they sent.
  useEffect(() => {
    if (status !== 'ready' || isOwner) return;
    const sent = getSentGifts(id);
    if (!sent.length) return;
    let alive = true;
    (async () => {
      const found: { giftId: string; from: string; message: string }[] = [];
      for (const s of sent.slice(-6)) {
        try {
          const res = await getThanks(id, s.giftId, s.token);
          if (res.thanks) found.push({ giftId: s.giftId, from: s.from || '', message: res.thanks });
        } catch {
          /* gift deleted or token stale */
        }
      }
      if (alive) setThanksNotes(found);
    })();
    return () => {
      alive = false;
    };
  }, [status, isOwner, id]);

  const activeIndex = activeLetter ? readable.findIndex((g) => g.id === activeLetter.id) : 0;
  const activeIsLastStory =
    storyMode && activeLetter ? !readable.some((g) => !openedSet.has(g.id) && g.id !== activeLetter.id) : false;
  const handleNextLetter = useCallback(() => {
    if (!activeLetter) return;
    const idx = readable.findIndex((g) => g.id === activeLetter.id);
    if (idx === -1) return;
    const nextUnopened = readable.slice(idx + 1).find((g) => !openedSet.has(g.id));
    if (storyMode) {
      if (nextUnopened) {
        const item = placed.find((p) => p.id === nextUnopened.id);
        if (item) triggerBurst([item.position[0], item.position[1] + 0.35, item.position[2]], giftColorHex(nextUnopened.color));
        openLetter(nextUnopened);
      } else {
        setStoryFinale(true);
      }
      return;
    }
    const next = nextUnopened || readable[(idx + 1) % readable.length];
    if (next && next.id !== activeLetter.id) {
      const item = placed.find((p) => p.id === next.id);
      if (item) triggerBurst([item.position[0], item.position[1] + 0.35, item.position[2]], giftColorHex(next.color));
      openLetter(next);
    }
  }, [activeLetter, readable, openedSet, placed, triggerBurst, openLetter, storyMode]);

  const handleSent = useCallback((gift: GiftData) => {
    setData((prev) => (prev ? { ...prev, gifts: [...prev.gifts, gift] } : prev));
    // A soft sparkle as the new box settles under the tree.
    window.setTimeout(() => {
      triggerBurst([0, 0.55, 2.45], giftColorHex(gift.color));
    }, 950);
  }, [triggerBurst]);

  if (status === 'loading') {
    return (
      <main className="tree-page tree-page--state">
        <div className="scene-layer scene-layer--fallback" aria-hidden />
        <TopBar onHelp={() => setHelpOpen(true)} />
        <SceneSkeleton ready={false} label={t.loader.label} />
        <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      </main>
    );
  }

  if (status === 'notfound' || !data || !tree) {
    const nf = t.notFound ?? {};
    return (
      <main className="tree-page tree-page--state">
        <div className="scene-layer scene-layer--fallback" aria-hidden />
        <TopBar onHelp={() => setHelpOpen(true)} />
        <div className="state-card state-card--notfound">
          <TreeMark size={54} />
          <h1>{status === 'error' ? t.giftSheet.failed : nf.title ?? 'Tree not found'}</h1>
          <p>{status === 'error' ? '' : nf.body ?? ''}</p>
          <div className="state-card__actions">
            {status === 'error' ? (
              <button type="button" className="btn btn--primary" onClick={() => { setStatus('loading'); void refresh(); }}>
                {t.common.tryAgain}
              </button>
            ) : (
              <button type="button" className="btn btn--primary" onClick={() => navigate(localizedPath(locale, 'home'))}>
                {nf.cta ?? t.home.make}
              </button>
            )}
            <button type="button" className="btn btn--ghost" onClick={() => navigate(localizedPath(locale, 'code'))}>
              {t.topbar.help === 'Help' ? 'Open with a code' : t.home.enterCode}
            </button>
          </div>
        </div>
        <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      </main>
    );
  }

  const dateLocale = formatDate(tree.createdAt, locale);
  const openedCount = gifts.filter((g) => openedSet.has(g.id)).length;
  const allOpened = readable.length > 0 && unopened.length === 0;
  const totalGifts = gifts.length;

  return (
    <main className={`tree-page ${activeLook.light === 'night' ? 'is-night' : ''}`}>
      <div className={`scene-layer ${sceneReady ? 'is-ready' : ''}`} aria-hidden data-scene-ready={sceneReady ? 'true' : 'false'}>
        <SceneSkeleton ready={sceneReady} label={t.loader.label} />
        {sceneMounted && (
          <Suspense fallback={null}>
            <Scene
              look={activeLook}
              gifts={placed}
              interactiveGifts
              onSelectGift={handleSelectGift}
              onReady={() => setSceneReady(true)}
              showMusicBox={musicTracks.length > 0}
              musicPlaying={soundMusic.playing}
              nameTag={tree.ownerName}
            />
          </Suspense>
        )}
      </div>
      <div className="scene-atmosphere" aria-hidden />

      <TopBar onHelp={() => setHelpOpen(true)} />

      <AnimatePresence>
        {newBanner && isOwner && (
          <motion.div
            className="new-banner glass"
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            <TreeMark size={17} />
            <span>{t.tree.newBanner}</span>
            <button type="button" className="icon-btn icon-btn--sm" onClick={() => setNewBanner(false)} aria-label={t.common.close}>
              <XIcon size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <section className={`tree-panel glass ${isOwner ? 'tree-panel--owner' : 'tree-panel--guest'}`} ref={panelRef} aria-label={t.tree.title(tree.ownerName)}>
        <div className="tree-panel__head">
          <div className="tree-panel__badge-row">
            <span className={`badge ${isOwner ? 'badge--owner' : 'badge--guest'}`}>{isOwner ? t.tree.badgeOwner : t.tree.badgeGuest}</span>
            <span className="tree-panel__made">{t.tree.madeOn(dateLocale)}</span>
          </div>
          <h1 className="tree-title">{t.tree.title(tree.ownerName)}</h1>
          <div className="tree-gifts-line">
            <span>{t.tree.giftsCount(totalGifts)}</span>
            {isOwner && unlocked && totalGifts > 0 && <span>{t.tree.openedCount(openedCount, totalGifts)}</span>}
          </div>
        </div>

        {unlocked ? (
          <div className="unlock-note">
            <GiftIcon size={16} />
            <span>
              {isOwner
                ? allOpened
                  ? t.tree.openedAll
                  : totalGifts > 0
                    ? t.tree.canOpen
                    : t.tree.shareFirst(tree.ownerName)
                : t.tree.waitNote}
            </span>
          </div>
        ) : (
          <Countdown iso={tree.unlockAt} now={now} occasion={tree.occasion} />
        )}

        <div className="tree-panel__actions">
          {isOwner ? (
            <>
              {unlocked && unopened.length > 0 && (
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={unopened.length > 1 ? handleOpenAll : handleOpenNext}
                >
                  <GiftIcon size={18} />
                  {unopened.length > 1 ? fc.story.openAll(unopened.length) : t.tree.openNext}
                </button>
              )}
              <button
                type="button"
                className={`btn btn--block ${unlocked && unopened.length > 0 ? 'btn--ghost' : 'btn--primary'}`}
                onClick={() => {
                  setShareOpen(true);
                  play('tap');
                }}
              >
                <ShareIcon size={17} />
                {t.tree.share}
              </button>
              <div className="tree-panel__grid">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCustomizeOpen(true)}>
                  <PencilIcon size={16} />
                  {t.tree.customize}
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setCodeOpen(true)}>
                  <LockIcon size={16} />
                  {t.tree.myCode}
                </button>
              </div>
              {letters.length > 0 && (
                <button type="button" className="text-link text-link--center" onClick={() => setLettersOpen(true)}>
                  <MailIcon size={15} />
                  {t.tree.myLetters(letters.length)}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn--primary btn--block"
                onClick={() => {
                  setGiftOpen(true);
                  play('tap');
                }}
              >
                <GiftIcon size={18} />
                {t.tree.leaveGift(tree.ownerName)}
              </button>
              <button type="button" className="btn btn--ghost btn--block" onClick={() => navigate(localizedPath(locale, 'home'), { state: { openCreate: true } })}>
                <TreeMark size={18} />
                {t.tree.likeWhatYouSee}
              </button>
            </>
          )}
          {totalGifts === 0 && (
            <p className="tree-panel__empty">{isOwner ? t.tree.shareFirst(tree.ownerName) : t.tree.firstGiftGuest}</p>
          )}
        </div>
      </section>

      {/* Guest-side thank-you notes for gifts sent from this browser */}
      {!isOwner &&
        thanksNotes
          .filter((n) => !dismissedThanks.has(n.giftId))
          .slice(0, 2)
          .map((n) => (
            <aside key={n.giftId} className="thanks-note glass" role="status">
              <div className="thanks-note__body">
                <span className="thanks-note__title">{fc.thanks.noteTitle}</span>
                <p className="thanks-note__text">
                  <strong>{fc.thanks.noteFrom(n.from || tree.ownerName)}</strong> {n.message}
                </p>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--sm"
                aria-label={t.common.close}
                onClick={() => setDismissedThanks((prev) => new Set(prev).add(n.giftId))}
              >
                <XIcon size={15} />
              </button>
            </aside>
          ))}

      {/* Compact background-music player for trees that picked songs. */}
      <MusicDock />

      {sceneMounted && (
        <Suspense fallback={null}>
          <GiftPanel
            open={giftOpen}
            onClose={() => setGiftOpen(false)}
            treeId={id}
            recipientName={tree.ownerName}
            onSent={handleSent}
          />
        </Suspense>
      )}
      <CustomizePanel
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        tree={tree}
        ownerKey={ownerKey}
        onPreview={(next) => setLook(next)}
        onSaved={(next, nextMusic) => {
          setLook(next);
          setData((prev) => (prev ? { ...prev, tree: { ...prev.tree, look: next, music: nextMusic } } : prev));
        }}
      />
      <ShareModal open={shareOpen} onClose={() => setShareOpen(false)} tree={tree} link={link} />
      <AccessCodeModal
        open={codeOpen}
        onClose={() => setCodeOpen(false)}
        treeId={id}
        ownerKey={ownerKey}
        ownerName={tree.ownerName}
        link={link}
      />
      <LettersModal
        open={lettersOpen}
        onClose={() => setLettersOpen(false)}
        letters={letters}
        onOpenLetter={(letter) => {
          setLettersOpen(false);
          window.setTimeout(() => openLetter(letter, { silent: true }), 180);
        }}
      />
      <LetterModal
        open={Boolean(activeLetter) || storyFinale}
        letter={activeLetter}
        index={Math.max(0, activeIndex)}
        total={readable.length || 1}
        onClose={handleLetterClose}
        onNext={
          storyMode
            ? activeIsLastStory || readable.length <= 1
              ? handleStoryFinish
              : handleNextLetter
            : readable.length > 1
              ? handleNextLetter
              : undefined
        }
        nextLabel={storyMode && (activeIsLastStory || readable.length <= 1) ? fc.story.finish : undefined}
        story={storyMode}
        finale={storyFinale}
        finaleNames={readable
          .map((g) => (g.signed === false || !g.from ? t.letter.anonymous : g.from))
          .filter((v): v is string => Boolean(v))}
        onFinishStory={handleLetterClose}
        canThank={isOwner && unlocked}
        onSendThanks={handleSendThanks}
        onDownloadThanks={handleDownloadThanks}
      />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      <span className="sr-only" aria-live="polite">
        {formatShortDate(tree.createdAt, locale)}
      </span>
    </main>
  );
}

