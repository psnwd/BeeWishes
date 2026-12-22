import { useEffect, useState } from 'react';
import { formatOwnerKey } from '../lib/codes';
import { Overlay, PanelHeader, useToast } from './ui';
import { CheckIcon, CopyIcon, DownloadIcon, KeyIcon, LinkIcon, LockIcon } from './Icons';
import { useI18n } from '../lib/i18n';
import { copyText, downloadBlob, generateKeyCard } from '../lib/shareCard';
import { useSound } from '../lib/sound';

export function AccessCodeModal({
  open,
  onClose,
  treeId,
  ownerKey,
  ownerName,
  link,
}: {
  open: boolean;
  onClose: () => void;
  treeId: string;
  ownerKey: string;
  ownerName: string;
  link: string;
}) {
  const { t } = useI18n();
  const c = t.code;
  const { toast } = useToast();
  const { play } = useSound();
  const [copied, setCopied] = useState<'access' | 'link' | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCopied(null);
      setSaving(false);
    }
  }, [open]);

  async function copy(kind: 'access' | 'link') {
    const value = kind === 'access' ? formatOwnerKey(ownerKey) : link;
    const ok = await copyText(value);
    if (!ok) return;
    setCopied(kind);
    play('tap');
    toast(kind === 'access' ? c.accessCopied : c.linkCopied, { tone: 'success' });
    window.setTimeout(() => setCopied(null), 2000);
  }

  async function saveCard() {
    setSaving(true);
    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const card = await generateKeyCard({
        treeCode: treeId,
        ownerKey: formatOwnerKey(ownerKey),
        link,
        name: ownerName,
        labels: {
          title: t.note?.title ?? c.secretLabel,
          privateLabel: c.private,
          publicLabel: c.publicLabel,
          secretLabel: c.secretLabel,
          linkLabel: c.linkLabel,
          warning: c.warning,
          publicHint: c.publicHint,
        },
      });
      downloadBlob(card.blob, card.filename);
      play('success');
      toast(c.savedImage, { tone: 'success' });
    } catch {
      toast(c.savedImageError, { tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Overlay open={open} onClose={onClose} variant="center" className="panel--code" labelledBy="code-title">
      <PanelHeader
        title={c.title}
        subtitle={t.note?.body ? String(t.note.body).replace(/\*\*/g, '') : undefined}
        onClose={onClose}
        titleId="code-title"
      />
      <div className="panel-body code-body">
        <div className="keycard">
          <div className="keycard__row keycard__row--secret">
            <div className="keycard__label">
              <LockIcon size={14} /> {c.secretLabel}
            </div>
            <div className="keycard__access">{formatOwnerKey(ownerKey)}</div>
            <div className="keycard__hint">{c.secretHint}</div>
          </div>
          <div className="keycard__row keycard__row--public">
            <div className="keycard__label">
              <KeyIcon size={14} /> {c.publicLabel}
            </div>
            <div className="keycard__tree">{treeId}</div>
            <div className="keycard__hint">{c.publicHint}</div>
          </div>
        </div>
        <div className="code-link">
          <LinkIcon size={16} />
          <span>{link}</span>
        </div>
        <p className="code-warning">{c.warning}</p>
        <div className="code-actions">
          <button type="button" className="btn btn--primary btn--block" onClick={() => copy('access')}>
            {copied === 'access' ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
            {copied === 'access' ? t.common.copied : c.copyAccess}
          </button>
          <div className="code-actions__row">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => copy('link')}>
              {copied === 'link' ? <CheckIcon size={15} /> : <LinkIcon size={15} />}
              {copied === 'link' ? t.common.copied : c.copyLink}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={saveCard} disabled={saving}>
              <DownloadIcon size={15} />
              {saving ? t.share.generating : c.saveImage}
            </button>
          </div>
        </div>
      </div>
    </Overlay>
  );
}
