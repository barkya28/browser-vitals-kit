import test from "node:test";
import assert from "node:assert/strict";
import { watchPage } from "@barkya28/browser-vitals-kit";
function fixture() {
  let now = 0;
  const document = Object.assign(new EventTarget(), {
    visibilityState: "visible",
  });
  const target = Object.assign(new EventTarget(), {
    document,
    performance: { now: () => now },
  });
  return {
    target,
    advance: (ms) => (now += ms),
    visibility: (value) => {
      document.visibilityState = value;
      document.dispatchEvent(new Event("visibilitychange"));
    },
    page: (type, persisted) =>
      target.dispatchEvent(Object.assign(new Event(type), { persisted })),
  };
}
test("counts each interval once and excludes cache time", () => {
  const f = fixture(),
    log = [];
  const m = watchPage((s, r) => log.push(r), f.target);
  f.advance(10);
  f.visibility("hidden");
  f.advance(4);
  f.visibility("hidden");
  f.page("pagehide", true);
  f.advance(500);
  f.visibility("visible");
  f.page("pageshow", true);
  f.page("pageshow", true);
  f.advance(3);
  assert.deepEqual(m.snapshot(), {
    phase: "visible",
    visibleMs: 13,
    hiddenMs: 4,
    restores: 1,
  });
  assert.deepEqual(log, ["start", "visibility", "pagehide", "pageshow"]);
});
test("independent sessions and idempotent stop", () => {
  const f = fixture(),
    a = watchPage(() => {}, f.target),
    b = watchPage(() => {}, f.target);
  f.advance(5);
  a.stop();
  a.stop();
  f.advance(4);
  f.visibility("hidden");
  assert.equal(a.snapshot().visibleMs, 5);
  assert.equal(b.snapshot().visibleMs, 9);
  assert.ok(Object.isFrozen(a.snapshot()));
});
test("a callback that fails at startup leaves no listeners", () => {
  const f = fixture();
  let count = 0;
  assert.throws(() =>
    watchPage(() => {
      if (++count === 1) throw Error("start");
    }, f.target),
  );
  f.visibility("hidden");
  assert.equal(count, 1);
});
test("non-persisted pagehide ends tracking even if pageshow follows", () => {
  const f = fixture();
  f.visibility("hidden");
  const m = watchPage(() => {}, f.target);
  f.advance(7);
  f.page("pagehide", false);
  f.advance(8);
  f.page("pageshow", true);
  assert.deepEqual(m.snapshot(), {
    phase: "stopped",
    visibleMs: 0,
    hiddenMs: 7,
    restores: 0,
  });
});
