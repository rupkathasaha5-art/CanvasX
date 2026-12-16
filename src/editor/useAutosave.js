import { useCallback, useEffect, useRef, useState } from 'react';
import { validBlock } from '../../shared/blocks.js';
import { api } from '../api.js';

export function useAutosave(project, blocks, dispatch) {
  const [saved, setSaved] = useState(project.document.blocks);
  const [revision, setRevision] = useState(project.revision);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(null);
  const inFlight = useRef(false);
  const dirty = blocks !== saved;
  const error = failure?.blocks === blocks ? failure.message : '';

  const save = useCallback(async () => {
    if (inFlight.current || blocks === saved) return;
    const invalid = blocks.findIndex(block => !validBlock(block));
    if (invalid >= 0) {
      setFailure({ blocks, message: 'Check section ' + (invalid + 1) + ' for invalid links, email or text longer than 4,000 characters.' });
      return;
    }
    inFlight.current = true;
    setBusy(true);
    dispatch('endGroup');
    setFailure(null);
    try {
      const result = await api('/projects/' + project._id, 'PATCH',
        { revision, document: { schemaVersion: 1, blocks } }, AbortSignal.timeout(20000));
      setRevision(result.revision);
      // A newer edit may already be on screen. Only acknowledge the submitted snapshot.
      setSaved(blocks);
    } catch (err) {
      setFailure({ blocks, message: err.message });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [blocks, saved, revision, project._id, dispatch]);

  useEffect(() => {
    if (!dirty || busy || error) return;
    const timer = setTimeout(save, 900);
    return () => clearTimeout(timer);
  }, [dirty, busy, error, save]);
  return { revision, dirty, busy, error, save };
}
