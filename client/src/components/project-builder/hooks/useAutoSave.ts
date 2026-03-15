import { useEffect, useRef, useState } from 'react';
import type { BuilderState } from './useProjectBuilder';

export function useAutoSave(
  profileId: string | undefined,
  state: BuilderState,
  onSave: () => Promise<void>,
) {
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!profileId || !state.isDirty || state.saving) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(async () => {
      try {
        await onSave();
        if (isMountedRef.current) setLastSaved(new Date());
      } catch {
        // onSave handles error state internally
      }
    }, 1500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, state.isDirty, state.fields, state.name, state.clientName]);

  return { lastSaved };
}
