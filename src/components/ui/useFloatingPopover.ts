import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

interface UseFloatingPopoverOptions {
  open: boolean;
  onClose: () => void;
  minWidth?: number;
  desiredHeight?: number;
}

/**
 * Computes fixed viewport coordinates for portaled dropdowns/calendars
 * so popovers are never clipped by modal overflow containers.
 */
export function useFloatingPopover({
  open,
  onClose,
  minWidth,
  desiredHeight = 260,
}: UseFloatingPopoverOptions) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverStyle, setPopoverStyle] = useState<CSSProperties>({});

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUpward = spaceBelow < desiredHeight && spaceAbove > spaceBelow;
    const width = minWidth ? Math.max(rect.width, minWidth) : rect.width;
    const clampedLeft = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - width - 8),
    );

    if (openUpward) {
      setPopoverStyle({
        position: "fixed",
        left: clampedLeft,
        bottom: window.innerHeight - rect.top + 6,
        width: minWidth ? undefined : rect.width,
        minWidth: minWidth ? width : undefined,
        maxHeight: Math.min(desiredHeight, Math.max(140, spaceAbove)),
        zIndex: 120,
      });
    } else {
      setPopoverStyle({
        position: "fixed",
        left: clampedLeft,
        top: rect.bottom + 6,
        width: minWidth ? undefined : rect.width,
        minWidth: minWidth ? width : undefined,
        maxHeight: Math.min(desiredHeight, Math.max(140, spaceBelow)),
        zIndex: 120,
      });
    }
  }, [desiredHeight, minWidth]);

  useEffect(() => {
    if (!open) return;

    const rafId = window.requestAnimationFrame(updatePosition);
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, onClose, updatePosition]);

  return { triggerRef, popoverRef, popoverStyle };
}
