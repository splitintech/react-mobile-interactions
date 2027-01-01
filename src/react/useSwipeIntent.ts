import { useCallback, useEffect, useRef } from "react";
import type {
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent,
} from "react";

import {
  DEFAULT_GESTURE_THRESHOLDS,
  type GesturePoint,
  type GestureTargetPolicy,
  type GestureThresholds,
  type SwipeDirection,
  getSwipeResult,
  pointFromPointer,
  pointFromTouch,
  shouldCommitSwipe,
  shouldIgnoreGestureTarget,
  shouldPreventScrollForSwipe,
  triggerHaptic,
} from "../core/gestures";

export type SwipeIntentHandlers = {
  onSwipe?: (direction: SwipeDirection, result: ReturnType<typeof getSwipeResult>) => void;
  onSwipeStart?: (point: GesturePoint) => void;
  onSwipeMove?: (point: GesturePoint) => void;
  onSwipeCancel?: () => void;
};

export type UseSwipeIntentOptions = SwipeIntentHandlers & {
  enabled?: boolean;
  thresholds?: Partial<GestureThresholds>;
  targetPolicy?: GestureTargetPolicy;
  preventScroll?: boolean;
  hapticPattern?: number | number[] | false;
};

type GestureInput =
  | { kind: "pointer"; id: number; pointerType: string }
  | { kind: "touch"; identifier: number };

type GestureTouch = Pick<Touch, "clientX" | "clientY" | "identifier">;

export function useSwipeIntent({
  enabled = true,
  thresholds,
  targetPolicy,
  preventScroll = true,
  hapticPattern,
  onSwipe,
  onSwipeStart,
  onSwipeMove,
  onSwipeCancel,
}: UseSwipeIntentOptions) {
  const activeRef = useRef<{ point: GesturePoint; input: GestureInput } | null>(null);
  const removeTouchMoveRef = useRef<(() => void) | null>(null);
  const mergedThresholds = { ...DEFAULT_GESTURE_THRESHOLDS, ...thresholds };
  const scrollOptionsRef = useRef({ enabled, preventScroll, thresholds: mergedThresholds });
  scrollOptionsRef.current = { enabled, preventScroll, thresholds: mergedThresholds };

  const clearTracking = useCallback(() => {
    activeRef.current = null;
    removeTouchMoveRef.current?.();
    removeTouchMoveRef.current = null;
  }, []);

  useEffect(() => clearTracking, [clearTracking]);

  const reset = useCallback(() => {
    clearTracking();
    onSwipeCancel?.();
  }, [clearTracking, onSwipeCancel]);

  const start = useCallback(
    (point: GesturePoint, target: EventTarget | null, input: GestureInput) => {
      if (!enabled || shouldIgnoreGestureTarget(target, targetPolicy)) {
        return false;
      }

      activeRef.current = { point, input };
      onSwipeStart?.(point);
      return true;
    },
    [enabled, onSwipeStart, targetPolicy],
  );

  const move = useCallback(
    (point: GesturePoint, preventDefault?: () => void) => {
      const startPoint = activeRef.current?.point;
      if (!enabled || !startPoint) {
        return;
      }

      onSwipeMove?.(point);
      if (preventScroll && shouldPreventScrollForSwipe(startPoint, point, mergedThresholds)) {
        preventDefault?.();
      }
    },
    [enabled, mergedThresholds, onSwipeMove, preventScroll],
  );

  const end = useCallback(
    (point: GesturePoint) => {
      const startPoint = activeRef.current?.point;
      clearTracking();

      if (!enabled || !startPoint) {
        return;
      }

      const result = getSwipeResult(startPoint, point);
      if (!shouldCommitSwipe(result, mergedThresholds) || !result.direction) {
        return;
      }

      if (hapticPattern !== false) {
        triggerHaptic(hapticPattern ?? 8);
      }

      onSwipe?.(result.direction, result);
    },
    [clearTracking, enabled, hapticPattern, mergedThresholds, onSwipe],
  );

  function activeTouch(touches: ArrayLike<GestureTouch>) {
    const input = activeRef.current?.input;
    if (input?.kind === "touch") {
      return Array.from(touches).find((touch) => touch.identifier === input.identifier);
    }
  }

  function matchesPointer(event: ReactPointerEvent<HTMLElement>) {
    const input = activeRef.current?.input;
    return input?.kind === "pointer" && input.id === event.pointerId;
  }

  const bind = {
    onTouchStart: (event: ReactTouchEvent<HTMLElement>) => {
      const touch = event.changedTouches?.[0] ?? event.touches[0];
      const active = activeRef.current;
      if (!touch || (active && (active.input.kind !== "pointer" || active.input.pointerType !== "touch"))) {
        return;
      }

      const input: GestureInput = { kind: "touch", identifier: touch.identifier };
      // A physical touch can produce both event families. Continue the same gesture.
      if (active) {
        active.input = input;
      } else if (!start(pointFromTouch(touch), event.target, input)) {
        return;
      }

      // React delegates touchmove to a passive listener. Cancel scroll at the bound element.
      const element = event.currentTarget;
      const preventTouchScroll = (moveEvent: TouchEvent) => {
        const options = scrollOptionsRef.current;
        const startPoint = activeRef.current?.point;
        const currentTouch = activeTouch(moveEvent.touches);
        if (
          options.enabled && options.preventScroll && moveEvent.cancelable &&
          startPoint && currentTouch &&
          shouldPreventScrollForSwipe(startPoint, pointFromTouch(currentTouch), options.thresholds)
        ) {
          moveEvent.preventDefault();
        }
      };
      element.addEventListener("touchmove", preventTouchScroll, { passive: false });
      removeTouchMoveRef.current = () => element.removeEventListener("touchmove", preventTouchScroll);
    },
    onTouchMove: (event: ReactTouchEvent<HTMLElement>) => {
      const touch = activeTouch(event.touches);
      if (touch) {
        move(pointFromTouch(touch));
      }
    },
    onTouchEnd: (event: ReactTouchEvent<HTMLElement>) => {
      const touch = activeTouch(event.changedTouches);
      if (touch) {
        end(pointFromTouch(touch));
      }
    },
    onTouchCancel: (event: ReactTouchEvent<HTMLElement>) => {
      if (activeTouch(event.changedTouches)) {
        reset();
      }
    },
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse" || event.isPrimary === false || activeRef.current) {
        return;
      }

      start(pointFromPointer(event), event.target, {
        kind: "pointer",
        id: event.pointerId,
        pointerType: event.pointerType,
      });
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      if (matchesPointer(event)) {
        move(pointFromPointer(event), event.cancelable ? () => event.preventDefault() : undefined);
      }
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      if (matchesPointer(event)) {
        end(pointFromPointer(event));
      }
    },
    onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => {
      if (matchesPointer(event)) {
        reset();
      }
    },
  };

  return {
    bind,
    reset,
    isTracking: () => activeRef.current !== null,
  };
}
