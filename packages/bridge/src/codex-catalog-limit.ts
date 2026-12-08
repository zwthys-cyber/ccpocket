// Optional catalog helpers are bounded independently of conversation connections.
let active = 0;
const waiters = new Set<() => void>();
const MAX_ACTIVE = 2;
const MAX_WAITERS = 32;

export async function acquireCatalogSlot(): Promise<() => void> {
  if (active >= MAX_ACTIVE) {
    if (waiters.size >= MAX_WAITERS) throw new Error("Codex catalog queue is full");
    await new Promise<void>((resolve, reject) => {
      const wake = () => {
        clearTimeout(timer);
        waiters.delete(wake);
        // Reserve before resolving so newcomers cannot steal the slot.
        active++;
        resolve();
      };
      const timer = setTimeout(() => {
        waiters.delete(wake);
        reject(new Error("Codex catalog queue timed out"));
      }, 5_000);
      waiters.add(wake);
    });
  } else {
    active++;
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    active--;
    waiters.values().next().value?.();
  };
}
