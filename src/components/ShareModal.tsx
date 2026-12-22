import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Overlay, PanelHeader, useToast } from './ui';
import { ClockIcon, CopyIcon, DownloadIcon, ShareIcon, TreeMark, XIcon } from './Icons';
import { useI18n } from '../lib/i18n';
import { getFeatureCopy } from '../lib/features';
import { captureTreeSnapshot, copyText, downloadBlob, generateIcs, generatePoster, generateQrCard, generateStoryCard, shareFileOrLink } from '../lib/shareCard';
import { styledQrDataUrl } from '../lib/qrDesign';
import { useSound } from '../lib/sound';
import type { TreeData } from '../types';

export function ShareModal({
  open,
  onClose,
  tree,
  link,
}: {
  open: boolean;
  onClose: () => void;
  tree: TreeData;
  link: string;
}) {
  const { t, locale } = useI18n();
  const s = t.share;
  const { toast } = useToast();
  const { play } = useSound();
  const [copied, setCopied] = useState(false);
  const [card, setCard] = useState<{ dataUrl: string; blob: Blob; filename: string } | null>(null);
  const [qrUrl, setQrUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [qrBusy, setQrBusy] = useState(false);
  const [posterBusy, setPosterBusy] = useState(false);
  const fc = getFeatureCopy(locale);
  const [preview, setPreview] = useState<{ src: string; alt: string; kind: 'qr' | 'story' } | null>(null);

  useEffect(() => {
    if (!open) {
      setPreview(null);
      return;
    }
    setCopied(false);
    setCard(null);
    setPreview(null);
    try {
      setQrUrl(styledQrDataUrl(link, 1024));
    } catch {
      setQrUrl('');
    }
    let alive = true;
    (async () => {
      setBusy(true);
      try {
        if (document.fonts?.ready) await document.fonts.ready;
        const snap = captureTreeSnapshot();
        const days = Math.max(0, Math.ceil((Date.parse(tree.unlockAt) - Date.now()) / 86400000));
        const titles: Record<string, string> = {
          es: 'Déjame un regalo\nen mi árbol.',
          pt: 'Deixe um presente\nna minha árvore.',
          fr: 'Laisse-moi un cadeau\nsur mon sapin.',
          de: 'Hinterlass mir ein Geschenk\nan meinem Baum.',
        };
        const subtitles: Record<string, string> = {
          es: 'Se abre el 25 de diciembre.',
          pt: 'Abre em 25 de dezembro.',
          fr: 'Il s’ouvre le 25 décembre.',
          de: 'Er öffnet am 25. Dezember.',
        };
        const daysLabels: Record<string, string> = {
          es: `Faltan ${days} días`,
          pt: `Faltam ${days} dias`,
          fr: `Encore ${days} jours`,
          de: `Noch ${days} Tage`,
        };
        const res = await generateStoryCard({
          treeName: tree.ownerName,
          link,
          daysLabel: days <= 0 ? t.tree.opensNow : days === 1 ? t.tree.opensTomorrow : daysLabels[locale] || `${days} days to go`,
          title: titles[locale] || 'Leave me a gift\non my tree.',
          subtitle: subtitles[locale] || 'It opens on December 25.',
          cta: t.tree.leaveGift(tree.ownerName),
          snapshot: snap,
        });
        if (alive) setCard(res);
      } catch {
        if (alive) setCard(null);
      } finally {
        if (alive) setBusy(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, tree.ownerName, tree.unlockAt, link, locale, t]);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setPreview(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [preview]);

  async function handleCopy() {
    const ok = await copyText(link);
    if (ok) {
      setCopied(true);
      play('tap');
      window.setTimeout(() => setCopied(false), 2000);
      toast(t.tree.linkCopied, { tone: 'success' });
    }
  }

  async function handleNativeShare() {
    let file: File | undefined;
    if (card) {
      try {
        file = new File([card.blob], card.filename, { type: card.blob.type || 'image/jpeg' });
      } catch {
        file = undefined;
      }
    }
    const ok = await shareFileOrLink({
      title: `${tree.ownerName}'s tree`,
      text: `${t.tree.shareText} ${link}`,
      url: link,
      file,
    });
    if (!ok) await handleCopy();
  }

  function handleDownload() {
    if (!card) return;
    downloadBlob(card.blob, card.filename);
    void copyText(link);
    play('success');
    toast(s.downloaded, { tone: 'success' });
  }

  async function handlePoster() {
    if (posterBusy) return;
    setPosterBusy(true);
    try {
      const snap = captureTreeSnapshot();
      const titles: Record<string, string> = {
        es: 'Déjame un regalo\nen mi árbol.',
        pt: 'Deixe um presente\nna minha árvore.',
        fr: 'Laisse-moi un cadeau\nsur mon sapin.',
        de: 'Hinterlass mir ein Geschenk\nan meinem Baum.',
      };
      const subtitles: Record<string, string> = {
        es: 'Se abre el 25 de diciembre.',
        pt: 'Abre em 25 de dezembro.',
        fr: "Il s'ouvre le 25 décembre.",
        de: 'Er öffnet am 25. Dezember.',
      };
      const res = await generatePoster({
        treeName: tree.ownerName,
        link,
        title: titles[locale] || 'Leave me a gift\non my tree.',
        subtitle: subtitles[locale] || 'It opens on December 25.',
        kicker: t.tree.leaveGift(tree.ownerName),
        snapshot: snap,
      });
      downloadBlob(res.blob, res.filename);
      play('success');
      toast(fc.share.poster, { tone: 'success' });
    } catch {
      toast(s.failed, { tone: 'error' });
    } finally {
      setPosterBusy(false);
    }
  }

  function handleCalendar() {
    const res = generateIcs({
      title: fc.share.icsTitle(tree.ownerName),
      description: fc.share.icsDesc,
      startIso: tree.unlockAt,
      url: link,
    });
    downloadBlob(res.blob, res.filename);
    play('tap');
  }

  async function handleQrDownload() {
    if (qrBusy) return;
    setQrBusy(true);
    try {
      const title = ({ es: 'Déjame un regalo\nen mi árbol.', pt: 'Deixe um presente\nna minha árvore.', fr: 'Laisse-moi un cadeau\nsur mon sapin.', de: 'Hinterlass mir ein Geschenk\nan meinem Baum.' } as Record<string, string>)[locale] || 'Leave me a gift\non my tree.';
      const subtitle = ({ es: 'Se abre el 25 de diciembre.', pt: 'Abre em 25 de dezembro.', fr: 'Il s’ouvre le 25 décembre.', de: 'Er öffnet am 25. Dezember.' } as Record<string, string>)[locale] || 'It opens on December 25.';
      const res = await generateQrCard({
        link,
        kicker: s.qrKicker ?? 'Scan to leave a gift',
        title,
        subtitle,
        footnote: s.qrFootnote ?? 'Point your camera at the code.',
      });
      downloadBlob(res.blob, res.filename);
      play('success');
      toast(s.qrSaved ?? 'QR card saved.', { tone: 'success' });
    } catch {
      toast(s.failed, { tone: 'error' });
    } finally {
      setQrBusy(false);
    }
  }

  return (
    <>
      <Overlay open={open} onClose={onClose} variant="center" className="panel--share" labelledBy="share-title">
        <PanelHeader title={s.title} subtitle={s.hint} onClose={onClose} titleId="share-title" />
        <div className="panel-body share-body">
          <div className="share-link">
            <div className="share-link__url" title={link}>
              {link}
            </div>
            <button type="button" className={`btn btn--primary btn--sm ${copied ? 'is-copied' : ''}`} onClick={handleCopy}>
              {copied ? t.common.copied : <><CopyIcon size={15} /> {s.copyLink}</>}
            </button>
          </div>
          <div className="share-qr">
            <button
              type="button"
              className="share-qr__thumb share-thumb-btn"
              onClick={() => qrUrl && setPreview({ src: qrUrl, alt: s.qrAlt ?? 'Custom QR code for your tree', kind: 'qr' })}
              disabled={!qrUrl}
              aria-label={s.qrAlt ?? 'Custom QR code for your tree'}
            >
              {qrUrl ? (
                <img src={qrUrl} alt={s.qrAlt ?? 'Custom QR code for your tree'} />
              ) : (
                <span className="share-story__placeholder">
                  <span className="shimmer" />
                </span>
              )}
            </button>
            <div className="share-story__text">
              <h3>{s.qrTitle ?? 'Scan to leave a gift'}</h3>
              <p>{s.qrHint ?? 'A custom QR card with your tree, good for prints, tags or a quick scan from another phone.'}</p>
              <div className="share-story__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={handleQrDownload} disabled={qrBusy || !qrUrl}>
                  <DownloadIcon size={15} />
                  {qrBusy ? s.generating : (s.saveQr ?? 'Save QR card')}
                </button>
              </div>
            </div>
          </div>
          <div className="share-story">
            <button
              type="button"
              className="share-story__thumb share-thumb-btn"
              onClick={() => card && setPreview({ src: card.dataUrl, alt: s.previewAlt, kind: 'story' })}
              disabled={!card}
              aria-label={s.previewAlt}
            >
              {card ? (
                <img src={card.dataUrl} alt={s.previewAlt} />
              ) : (
                <span className="share-story__placeholder">
                  {busy ? <span className="shimmer" /> : <TreeMark size={22} />}
                </span>
              )}
            </button>
            <div className="share-story__text">
              <h3>{s.storyTitle}</h3>
              <p>{s.storyHint}</p>
              <div className="share-story__actions">
                <button type="button" className="btn btn--primary btn--sm" onClick={handleDownload} disabled={!card || busy}>
                  <DownloadIcon size={16} />
                  {busy ? s.generating : s.download}
                </button>
                {typeof navigator.share === 'function' && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={handleNativeShare}>
                    <ShareIcon size={15} />
                    {s.send}
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="share-extras">
            <button type="button" className="btn btn--ghost btn--sm" onClick={handlePoster} disabled={posterBusy}>
              <DownloadIcon size={15} />
              {posterBusy ? s.generating : fc.share.poster}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={handleCalendar}>
              <ClockIcon size={15} />
              {fc.share.calendar}
            </button>
          </div>
        </div>
      </Overlay>
      {preview && typeof document !== 'undefined' && createPortal(
        <div
          className="image-preview"
          role="dialog"
          aria-modal="true"
          aria-label={preview.alt}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPreview(null);
          }}
        >
          <div className={`image-preview__card image-preview__card--${preview.kind}`}>
            <button
              type="button"
              className="icon-btn icon-btn--glass image-preview__close"
              onClick={() => setPreview(null)}
              aria-label={t.common.close}
              autoFocus
            >
              <XIcon size={18} />
            </button>
            <img src={preview.src} alt={preview.alt} />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
