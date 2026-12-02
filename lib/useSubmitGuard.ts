import { useCallback, useRef } from "react";

/**
 * Cegah submit ganda (klik dobel / Enter berulang) yang bisa membuat data dobel.
 * Selama handler sebelumnya belum selesai, panggilan berikutnya diabaikan.
 *
 *   const guard = useSubmitGuard();
 *   const handleSubmit = guard(async (e: React.FormEvent) => { ... });
 */
export function useSubmitGuard() {
  const busy = useRef(false);

  return useCallback(
    <Args extends unknown[]>(handler: (...args: Args) => Promise<void>) =>
      async (...args: Args) => {
        // Tetap cegah submit bawaan form walau sedang sibuk (agar halaman tidak reload)
        (args[0] as { preventDefault?: () => void } | undefined)?.preventDefault?.();
        if (busy.current) return;
        busy.current = true;
        try {
          await handler(...args);
        } finally {
          busy.current = false;
        }
      },
    []
  );
}
