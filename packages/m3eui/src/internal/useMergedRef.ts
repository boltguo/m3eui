import * as React from "react";

export function useMergedRef<T>(
  local: React.RefObject<T | null>,
  forwarded: React.Ref<T> | undefined,
): React.RefCallback<T> {
  return React.useMemo(() => {
    let cleanup: ReturnType<React.RefCallback<T>>;
    return (node: T | null) => {
      local.current = node;
      if (typeof forwarded === "function") {
        if (node === null && typeof cleanup === "function") {
          cleanup();
          cleanup = undefined;
        } else {
          cleanup = forwarded(node);
        }
      } else if (forwarded) {
        forwarded.current = node;
      }
    };
  }, [local, forwarded]);
}
