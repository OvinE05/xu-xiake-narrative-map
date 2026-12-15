import { useLayoutEffect, type RefObject } from 'react';

export function useDialogFocus(
  firstFocus: RefObject<HTMLElement | null>,
  open = true,
  returnFocus?: HTMLElement | null,
) {
  useLayoutEffect(() => {
    if (!open) return;
    const previous = returnFocus ?? document.activeElement;
    const entry = firstFocus.current;
    const dialog = entry?.closest('[role="dialog"]');
    entry?.focus({ preventScroll: true });

    return () => {
      requestAnimationFrame(() => {
        if (dialog?.isConnected) return;
        const current = document.activeElement;
        if (current && current !== document.body && !dialog?.contains(current)) return;
        if (previous instanceof HTMLElement && previous !== document.body &&
            previous.isConnected && previous.getClientRects().length && !previous.closest('[inert]')) {
          previous.focus({ preventScroll: true });
        } else {
          const topDialog = [...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')].at(-1);
          const fallback = topDialog
            ? topDialog.querySelector<HTMLElement>('[data-dialog-focus]')
            : document.querySelector<HTMLElement>('[data-atlas-focus]');
          fallback?.focus({ preventScroll: true });
        }
      });
    };
  }, [firstFocus, open, returnFocus]);
}
