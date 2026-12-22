import { useEffect, useRef, useState } from 'react';
import { Overlay, PanelHeader, useToast } from './ui';
import { LookEditor } from './LookEditor';
import { MusicPicker } from './MusicPicker';
import { MusicIcon } from './Icons';
import { useI18n } from '../lib/i18n';
import { useIsDesktop } from '../lib/hooks';
import { useSound } from '../lib/sound';
import { musicSummary, useMusicLibrary } from '../lib/music';
import type { TreeData, TreeLook } from '../types';
import { updateTree } from '../lib/api';

export function CustomizePanel({
  open,
  onClose,
  tree,
  ownerKey,
  onPreview,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  tree: TreeData;
  ownerKey: string;
  onPreview: (look: TreeLook) => void;
  onSaved: (look: TreeLook, music: string[]) => void;
}) {
  const { t } = useI18n();
  const isDesktop = useIsDesktop();
  const { play, music } = useSound();
  const { pause: pauseBackground, resume: resumeBackground } = music;
  const pausedForEditRef = useRef(false);
  const { toast } = useToast();
  const [draft, setDraft] = useState<TreeLook>(tree.look);
  const [musicIds, setMusicIds] = useState<string[]>(tree.music ?? []);
  const [musicOpen, setMusicOpen] = useState(false);
  const { tracks: musicTracks } = useMusicLibrary(open || (tree.music?.length ?? 0) > 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDraft(tree.look);
      setMusicIds(tree.music ?? []);
      setMusicOpen(false);
      setError('');
      setBusy(false);
    } else {
      setMusicOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Pause the page's background playlist while the edit panel is open and
  // resume it when the panel closes. Previews inside the music picker then
  // play on their own without layering over the page music.
  useEffect(() => {
    if (!open || !music.playing) return;
    pausedForEditRef.current = true;
    pauseBackground();
  }, [open, music.playing, pauseBackground]);

  useEffect(() => {
    if (open || !pausedForEditRef.current) return;
    pausedForEditRef.current = false;
    resumeBackground();
  }, [open, resumeBackground]);

  function change(next: TreeLook) {
    setDraft(next);
    setError('');
    onPreview(next);
  }

  function cancel() {
    onPreview(tree.look);
    onClose();
  }

  async function save() {
    setBusy(true);
    setError('');
    try {
      await updateTree(tree.id, ownerKey, draft, tree.ownerName, musicIds);
      setBusy(false);
      play('success');
      onSaved(draft, musicIds);
      toast(t.look?.saved ?? 'Done, your tree changed.', { tone: 'success' });
      onClose();
    } catch {
      setBusy(false);
      setError(t.look?.error ?? 'Could not save. Try again.');
      play('error');
    }
  }

  return (
    <>
      <Overlay
        open={open}
        onClose={cancel}
        variant={isDesktop ? 'right' : 'bottom'}
        className="panel--customize"
        labelledBy="customize-title"
      >
        <PanelHeader
          title={t.tree.customize}
          subtitle={t.look?.hint}
          onClose={cancel}
          titleId="customize-title"
        />
        <div className="panel-form">
          <div className="panel-body customize-body">
            <div className="music-pick">
              <div className="music-pick__text">
                <span className="music-pick__label">{t.music?.label ?? 'Background music'}</span>
                <span className="music-pick__value">
                  {musicIds.length ? musicSummary(musicIds, musicTracks) : (t.music?.none ?? 'No music')}
                </span>
              </div>
              <button type="button" className="btn btn--ghost btn--sm music-pick__btn" onClick={() => setMusicOpen(true)}>
                <MusicIcon size={15} />
                {musicIds.length ? (t.music?.change ?? 'Change songs') : (t.music?.choose ?? 'Choose songs')}
              </button>
            </div>
            <LookEditor look={draft} onChange={change} idPrefix="customize" ownerName={tree.ownerName} />
          </div>
          <div className="panel-foot">
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="panel-actions">
              <button type="button" className="btn btn--ghost" onClick={cancel}>
                {t.common.cancel}
              </button>
              <button type="button" className="btn btn--primary" onClick={save} disabled={busy}>
                {busy ? (t.look?.saving ?? 'Saving…') : (t.look?.save ?? 'Save')}
              </button>
            </div>
          </div>
        </div>
      </Overlay>

      <MusicPicker
        open={musicOpen}
        onClose={() => setMusicOpen(false)}
        selected={musicIds}
        onSave={setMusicIds}
      />
    </>
  );
}
