import { useEffect, useState, type RefObject } from 'react';

/** Lleva el foco al elemento al montarse, si así se indicó en ese momento. */
export function useFocusOnMount(ref: RefObject<HTMLElement | null>, enabled: boolean): void {
  const [shouldFocus] = useState(enabled);
  useEffect(() => {
    if (shouldFocus) ref.current?.focus();
  }, [ref, shouldFocus]);
}
