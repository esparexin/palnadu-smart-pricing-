'use client';
import { createContext, useContext, useEffect, useId, useState } from 'react';

export interface WorkflowActivity {
  dirty: boolean;
  busy: boolean;
}
export const WorkflowActivityContext = createContext<
  (id: string, state: WorkflowActivity | null) => void
>(() => {});

/** Each form owns its dirty flag; saving one form does not clear another form. */
export function useWorkflowActivity(busy = false) {
  const report = useContext(WorkflowActivityContext);
  const id = useId();
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    report(id, { dirty, busy });
  }, [report, id, dirty, busy]);
  useEffect(() => () => report(id, null), [report, id]);
  return { markDirty: () => setDirty(true), markSaved: () => setDirty(false) };
}
