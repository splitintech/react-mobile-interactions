import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useSwipeIntent, type SwipeIntentHandlers } from "../src/react/useSwipeIntent";

function pointerEvent(type: string, init: { pointerId: number; pointerType: string; clientX: number; clientY: number }) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, {
    pointerId: { value: init.pointerId },
    pointerType: { value: init.pointerType },
    clientX: { value: init.clientX },
    clientY: { value: init.clientY },
  });
  return event;
}

function SwipeProbe({ enabled = true, ...handlers }: SwipeIntentHandlers & { enabled?: boolean }) {
  const { bind } = useSwipeIntent({ enabled, ...handlers, hapticPattern: false });
  return <div data-testid="swipe" {...bind} />;
}

describe("useSwipeIntent", () => {
  it("fires touch swipes that satisfy thresholds", () => {
    const onSwipe = vi.fn();
    render(<SwipeProbe onSwipe={onSwipe} />);

    const element = screen.getByTestId("swipe");
    fireEvent.touchStart(element, { touches: [{ clientX: 120, clientY: 40 }] });
    fireEvent.touchEnd(element, { changedTouches: [{ clientX: 20, clientY: 42 }] });

    expect(onSwipe).toHaveBeenCalledWith("left", expect.objectContaining({ direction: "left" }));
  });

  it("fires pointer swipes for non-mouse pointers", () => {
    const onSwipe = vi.fn();
    render(<SwipeProbe onSwipe={onSwipe} />);

    const element = screen.getByTestId("swipe");
    fireEvent(element, pointerEvent("pointerdown", { pointerId: 1, pointerType: "touch", clientX: 20, clientY: 40 }));
    fireEvent(element, pointerEvent("pointerup", { pointerId: 1, pointerType: "touch", clientX: 100, clientY: 42 }));

    expect(onSwipe).toHaveBeenCalledWith("right", expect.any(Object));
  });

  it("tracks a physical contact once when both pointer and touch events arrive", () => {
    const onSwipe = vi.fn();
    const onSwipeStart = vi.fn();
    const onSwipeMove = vi.fn();
    const onSwipeCancel = vi.fn();
    render(<SwipeProbe {...{ onSwipe, onSwipeStart, onSwipeMove, onSwipeCancel }} />);

    const element = screen.getByTestId("swipe");
    const input = { clientX: 125, clientY: 40, pointerId: 1, pointerType: "touch" };
    const touch = { clientX: 125, clientY: 40, identifier: 2 };
    const moved = { ...touch, clientX: 25 };
    fireEvent(element, pointerEvent("pointerdown", input));
    fireEvent.touchStart(element, { touches: [touch], changedTouches: [touch] });
    fireEvent(element, pointerEvent("pointermove", { ...input, clientX: 25 }));
    fireEvent.touchMove(element, { touches: [moved], changedTouches: [moved] });
    fireEvent(element, pointerEvent("pointercancel", { ...input, clientX: 25 }));
    fireEvent.touchEnd(element, { touches: [], changedTouches: [moved] });

    expect(onSwipeStart).toHaveBeenCalledOnce();
    expect(onSwipeMove).toHaveBeenCalledOnce();
    expect(onSwipeCancel).not.toHaveBeenCalled();
    expect(onSwipe).toHaveBeenCalledExactlyOnceWith("left", expect.any(Object));
  });

  it("ignores disabled gestures and interactive targets", () => {
    const onSwipe = vi.fn();
    const { rerender } = render(<SwipeProbe onSwipe={onSwipe} enabled={false} />);

    const element = screen.getByTestId("swipe");
    fireEvent.touchStart(element, { touches: [{ clientX: 120, clientY: 40 }] });
    fireEvent.touchEnd(element, { changedTouches: [{ clientX: 20, clientY: 42 }] });
    expect(onSwipe).not.toHaveBeenCalled();

    rerender(
      <button data-testid="swipe">
        <SwipeProbe onSwipe={onSwipe} />
      </button>,
    );
  });
});
