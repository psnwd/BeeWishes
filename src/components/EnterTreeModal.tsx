import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from '../lib/router';
import { Overlay, PanelHeader } from './ui';
import { KeyIcon } from './Icons';
import { useT } from '../lib/i18n';
import { EASE_OUT } from '../lib/motion';
import {
  formatOwnerKey,
  isValidOwnerChars,
  isValidOwnerKey,
  isValidTreeChars,
  isValidTreeId,
  normalizeOwnerKey,
  normalizeTreeId,
  parseCodeInput,
} from '../lib/codes';
import { getTree } from '../lib/api';
import { saveOwnedTree } from '../lib/storage';

type Field = 'tree' | 'code';

export function EnterTreeModal({
  open,
  onClose,
  onEntered,
}: {
  open: boolean;
  onClose: () => void;
  onEntered?: () => void;
}) {
  const t = useT();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const e = t.enter;
  const [treeInput, setTreeInput] = useState('');
  const [accessInput, setAccessInput] = useState('');
  const [error, setError] = useState('');
  const [errorField, setErrorField] = useState<Field>('tree');
  const [note, setNote] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wrongTree, setWrongTree] = useState('');

  useEffect(() => {
    if (open) {
      setTreeInput('');
      setAccessInput('');
      setError('');
      setNote('');
      setBusy(false);
      setShowHelp(false);
      setWrongTree('');
      setErrorField('tree');
    }
  }, [open]);

  function fail(message: string, field: Field) {
    setError(message);
    setErrorField(field);
  }

  function handleTreeChange(raw: string) {
    setError('');
    setNote('');
    setWrongTree('');
    if (/\/(?:a|t)\//i.test(raw)) {
      const parsed = parseCodeInput(raw);
      setTreeInput(parsed.treeId);
      if (parsed.ownerKey) setAccessInput(formatOwnerKey(parsed.ownerKey));
      return;
    }
    const stripped = raw.replace(/[^a-z0-9]/gi, '');
    // Pasting an 8-character access code into the first field? Move it over.
    if (stripped.length === 8 && isValidOwnerChars(stripped)) {
      setAccessInput(formatOwnerKey(stripped));
      setTreeInput('');
      setNote(e.movedAccess);
      return;
    }
    setTreeInput(raw);
  }

  function handleAccessChange(raw: string) {
    setError('');
    setNote('');
    setWrongTree('');
    if (/\/(?:a|t)\//i.test(raw)) {
      const parsed = parseCodeInput(raw);
      if (parsed.treeId) setTreeInput(parsed.treeId);
      if (parsed.ownerKey) setAccessInput(formatOwnerKey(parsed.ownerKey));
      return;
    }
    setAccessInput(formatOwnerKey(raw));
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setError('');
    setNote('');
    setWrongTree('');

    let treeId = normalizeTreeId(treeInput);
    let key = normalizeOwnerKey(accessInput);
    if (/\/(?:a|t)\//i.test(treeInput)) {
      const parsed = parseCodeInput(treeInput);
      treeId = parsed.treeId;
      key = key || parsed.ownerKey;
    }
    if (treeId.length === 0 && key.length === 0) return fail(e.needCode, 'tree');
    if (!treeId && key.length !== 6) return fail(e.needCode, 'tree');

    // Convenient swap when the codes were typed in opposite fields.
    if (isValidTreeId(key.toLowerCase()) && treeId.length === 8 && isValidOwnerKey(treeId)) {
      const tmp = treeId;
      treeId = key.toLowerCase();
      key = normalizeOwnerKey(tmp);
      setTreeInput(treeId);
      setAccessInput(formatOwnerKey(key));
      setNote(e.swapped);
    } else if (!treeId && isValidTreeId(key.toLowerCase()) && key.length === 6) {
      treeId = key.toLowerCase();
      key = '';
      setTreeInput(treeId);
    }

    // If the tree field holds an 8-character access code, move it.
    if (treeId.length === 8 && isValidOwnerKey(treeId) && !key) {
      setAccessInput(formatOwnerKey(treeId));
      setTreeInput('');
      setNote(e.movedAccess);
      return fail(e.movedAccess, 'tree');
    }

    if (!treeId) return fail(e.needCode, 'tree');
    if (!isValidTreeChars(treeId)) return fail(e.badTree, 'tree');
    if (!isValidTreeId(treeId)) return fail(t.messages.treeLength(treeId.length), 'tree');
    if (key) {
      if (!isValidOwnerChars(key)) return fail(e.keyChars, 'code');
      if (!isValidOwnerKey(key)) return fail(t.messages.keyLength(key.length), 'code');
    }

    setBusy(true);
    try {
      const data = await getTree(treeId, key || undefined);
      if (key && !data.isOwner) {
        setBusy(false);
        setWrongTree(treeId);
        return fail(t.messages.wrongKey, 'code');
      }
      if (data.isOwner) {
        saveOwnedTree(treeId, formatOwnerKey(key), { name: data.tree.ownerName, at: data.tree.createdAt });
      }
      onClose();
      onEntered?.();
      navigate(`/a/${treeId}`);
    } catch (err) {
      setBusy(false);
      const status = (err as { status?: number }).status;
      const code = (err as { code?: string }).code;
      if (status === 404 || code === 'not_found') {
        return fail(t.messages.notFound(treeId), 'tree');
      }
      return fail(code === 'offline' ? t.giftSheet?.offline : t.messages.notFound(treeId), 'tree');
    }
  }

  return (
    <Overlay open={open} onClose={onClose} variant="center" className="panel--enter" labelledBy="enter-title">
      <PanelHeader
        title={e.title}
        subtitle={e.subtitle}
        onClose={onClose}
        titleId="enter-title"
      />
      <form className="panel-body enter-form" onSubmit={submit} noValidate>
        <div className="field">
          <div className="field-label-row">
            <label htmlFor="tree-code" className="field-label">
              {e.treeCode}
            </label>
            <button
              type="button"
              className="field-help"
              aria-expanded={showHelp}
              aria-controls="tree-link-help"
              onClick={() => setShowHelp((v) => !v)}
            >
              {e.whereLink}
            </button>
          </div>
          <input
            id="tree-code"
            data-autofocus="true"
            className="input"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={e.treePlaceholder}
            value={treeInput}
            onChange={(ev) => handleTreeChange(ev.target.value)}
            aria-invalid={Boolean(error) && errorField === 'tree'}
            aria-describedby={error && errorField === 'tree' ? 'enter-error' : 'tree-code-hint'}
          />
          <p className="hint" id="tree-code-hint">
            {e.treeCodeHint}
          </p>
          <AnimatePresence initial={false}>
            {showHelp && (
              <motion.div
                className="link-help-wrap"
                initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.28, ease: EASE_OUT }}
              >
                <div className="link-help" id="tree-link-help">
                  <p>{e.linkHelp?.is}</p>
                  <ol className="simple-steps">
                    {(e.linkHelp?.steps ?? []).map((s: string, i: number) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                  <p className="hint">{e.linkHelp?.lost}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="field">
          <label htmlFor="access-code" className="field-label">
            {e.accessCode}
            <span className="field-optional">{e.optional}</span>
          </label>
          <div className="input-with-icon">
            <KeyIcon size={17} className="input-icon" />
            <input
              id="access-code"
              className="input input--code"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="ABCD-EFGH"
              value={accessInput}
              onChange={(ev) => handleAccessChange(ev.target.value)}
              aria-invalid={Boolean(error) && errorField === 'code'}
              aria-describedby={error && errorField === 'code' ? 'enter-error' : 'access-code-hint'}
            />
          </div>
          <p className="hint" id="access-code-hint">
            {e.accessCodeHint}{' '}
            <a className="text-link text-link--inline" href="/code" onClick={(ev) => { ev.preventDefault(); onClose(); navigate('/code'); }}>
              {e.lost}
            </a>
          </p>
        </div>
        {note && !error && (
          <p className="enter-note" role="status">
            {note}
          </p>
        )}
        {error && (
          <p className="error" id="enter-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
          {busy ? e.checking : accessInput ? e.goOwner : e.go}
        </button>
        {wrongTree && (
          <button
            type="button"
            className="btn btn--ghost btn--block"
            onClick={() => {
              onClose();
              navigate(`/a/${wrongTree}`);
            }}
          >
            {e.asGuest}
          </button>
        )}
      </form>
    </Overlay>
  );
}

