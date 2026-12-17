export type Phase = "visible" | "hidden" | "suspended" | "stopped";
export type Reason = "start" | "visibility" | "pagehide" | "pageshow" | "stop";
export interface Snapshot {
  readonly phase: Phase;
  readonly visibleMs: number;
  readonly hiddenMs: number;
  readonly restores: number;
}
export type Observer = (snapshot: Snapshot, reason: Reason) => void;
export interface Monitor {
  snapshot(): Snapshot;
  stop(): void;
}

/** Start one independent measurement. Importing this module never reads browser globals. */
export function watchPage(
  observer: Observer,
  target: Window = window,
): Monitor {
  const doc = target.document;
  const current = () =>
    doc.visibilityState === "visible" ? "visible" : "hidden";
  let phase: Phase = current();
  let visible = 0,
    hidden = 0,
    restores = 0;
  let since = target.performance.now();
  const read = (now: number): Snapshot =>
    Object.freeze({
      phase,
      restores,
      visibleMs: visible + (phase === "visible" ? now - since : 0),
      hiddenMs: hidden + (phase === "hidden" ? now - since : 0),
    });
  function transition(next: Phase, reason: Reason) {
    if (phase === "stopped" || phase === next) return;
    const now = target.performance.now();
    const previous = read(now);
    visible = previous.visibleMs;
    hidden = previous.hiddenMs;
    since = now;
    phase = next;
    observer(read(now), reason);
  }
  function onVisibility() {
    if (phase !== "suspended") transition(current(), "visibility");
  }
  function onHide(event: PageTransitionEvent) {
    if (event.persisted) transition("suspended", "pagehide");
    else finish("pagehide");
  }
  function onShow(event: PageTransitionEvent) {
    if (event.persisted && phase === "suspended") {
      restores++;
      transition(current(), "pageshow");
    }
  }
  function detach() {
    doc.removeEventListener("visibilitychange", onVisibility);
    target.removeEventListener("pagehide", onHide);
    target.removeEventListener("pageshow", onShow);
  }
  function finish(reason: "pagehide" | "stop") {
    detach();
    transition("stopped", reason);
  }
  doc.addEventListener("visibilitychange", onVisibility);
  target.addEventListener("pagehide", onHide);
  target.addEventListener("pageshow", onShow);
  try {
    observer(read(since), "start");
  } catch (error) {
    detach();
    throw error;
  }
  return {
    snapshot: () => read(target.performance.now()),
    stop: () => finish("stop"),
  };
}
