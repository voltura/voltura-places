import { useId, useLayoutEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import type { Message } from "../foundation/i18n";
import { dismissPopup } from "../ui/dismissPopup";
import { useOverlayScrollLock } from "../ui/useOverlayScrollLock";

export type SaveBarPreference = {
  desktop: boolean;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
};

type Props = {
  t: (key: Message) => string;
  saveBar: SaveBarPreference;
};

export function SaveBarSetting({ t, saveBar }: Props) {
  const hint = useId();

  return (
    <label className="gps-setting">
      <span>{t("autoHideControls")}</span>
      <input
        type="checkbox"
        role="switch"
        aria-label={t("autoHideControls")}
        aria-describedby={hint}
        checked={saveBar.enabled}
        onChange={(event) => saveBar.onChange(event.target.checked)}
      />
      <small id={hint}>{t(saveBar.desktop ? "autoHideDesktopHint" : "autoHideControlsHint")}</small>
    </label>
  );
}

export function SaveBarShortcut({
  t,
  saveBar,
  open,
  onOpenChange,
}: Props & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useOverlayScrollLock(panel, open);
  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    panel.current?.querySelector("input")?.focus({ preventScroll: true });

    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        dismissPopup(event, () => {
          onOpenChange(false);
          trigger.current?.focus({ preventScroll: true });
        });
      }
    };

    // WebKit can move focus to the document when the switch is clicked.
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onOpenChange(false);
        trigger.current?.focus({ preventScroll: true });
      }
    };

    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape, true);

    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape, true);
    };
  }, [open, onOpenChange]);

  return (
    <div
      className="save-bar-preferences"
      ref={root}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          onOpenChange(false);
        }
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="icon-button"
        aria-label={t("autoHideControls")}
        data-tooltip={open ? "" : t("autoHideControls")}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => onOpenChange(!open)}
      >
        <ChevronDown size={24} aria-hidden="true" />
      </button>
      {open && (
        <div ref={panel} id={id} className="library-options save-bar-panel">
          <SaveBarSetting t={t} saveBar={saveBar} />
        </div>
      )}
    </div>
  );
}
