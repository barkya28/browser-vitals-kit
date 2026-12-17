import { onMounted, onUnmounted, shallowRef } from "vue";
import {
  watchPage,
  type Monitor,
  type Snapshot,
} from "@barkya28/browser-vitals-kit";

// A transition log needs updates only when the phase changes.
export function usePageTime() {
  const latest = shallowRef<Snapshot>();
  let monitor: Monitor | undefined;
  onMounted(() => {
    monitor = watchPage((state) => {
      latest.value = state;
    });
  });
  onUnmounted(() => monitor?.stop());
  return latest;
}
