import { useEffect, type ReactElement } from "react";

// Keep layout wrappers for compound controls whose hint differs from the name.
export function Tooltip({ text, children }: { text: string; children: ReactElement }) {
  return (
    <span className="tooltip-trigger" data-tooltip={text}>
      {children}
    </span>
  );
}

// One floating hint for the entire app. Event delegation also handles controls
// created by the map, without mounting a popover for every list entry.
export function TooltipLayer() {
  useEffect(() => {
    let target: HTMLElement | null = null;
    let tip: HTMLDivElement | null = null;
    let pending: ReturnType<typeof setTimeout> | undefined;
    let closing: ReturnType<typeof setTimeout> | undefined;
    let keyboardFocus = false;
    const observer = new MutationObserver(() => {
      if (
        !target?.isConnected ||
        !target.getClientRects().length ||
        target.closest("dialog:not([open]),[inert]") ||
        !tip?.isConnected
      ) {
        close();
      } else if (
        tip.textContent !== (target.dataset.tooltip ?? target.getAttribute("aria-label"))
      ) {
        const trigger = target;
        close();
        target = trigger;
        display(trigger);
      }
    });

    const close = () => {
      clearTimeout(pending);
      clearTimeout(closing);
      observer.disconnect();
      tip?.remove();
      tip = null;
      target = null;
    };

    const display = (trigger: HTMLElement) => {
      const text = trigger.dataset.tooltip ?? trigger.getAttribute("aria-label");
      if (!text || trigger.closest("[inert]")) {
        close();

        return;
      }
      const anchor = trigger.getBoundingClientRect();
      if (
        !trigger.isConnected ||
        trigger !== target ||
        !trigger.getClientRects().length ||
        anchor.bottom < 0 ||
        anchor.top > innerHeight
      ) {
        return;
      }
      const element = document.createElement("div");
      element.className = "app-tooltip";
      element.setAttribute("role", "tooltip");
      element.setAttribute("popover", "manual");
      element.textContent = text;
      (
        trigger.closest("dialog[open], main, header, footer, [role=region]") ?? document.body
      ).appendChild(element);
      element.showPopover?.();
      const box = element.getBoundingClientRect();
      const center = anchor.left + anchor.width / 2;
      const left = Math.max(9, Math.min(center - box.width / 2, innerWidth - box.width - 9));
      const above = anchor.top - box.height - 10;
      // Keep the label above an email or verification field visible while typing.
      const below =
        (above < 8 || trigger instanceof HTMLInputElement) &&
        anchor.bottom + box.height + 10 < innerHeight;
      element.style.left = left + "px";
      element.style.top =
        Math.max(8, Math.min(below ? anchor.bottom + 10 : above, innerHeight - box.height - 8)) +
        "px";
      element.dataset.side = below ? "bottom" : "top";
      element.style.setProperty(
        "--tip-arrow",
        Math.min(box.width - 14, Math.max(14, center - left)) + "px",
      );
      tip = element;
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["open", "inert", "data-tooltip", "aria-label"],
      });
    };

    const candidate = (node: EventTarget | null) => {
      if (!(node instanceof Element)) {
        return null;
      }
      const explicit = node.closest<HTMLElement>("[data-tooltip]");
      if (explicit) {
        return explicit;
      }
      const button = node.closest<HTMLElement>("button[aria-label]");

      return button && !button.innerText.trim() ? button : null;
    };

    const request = (node: EventTarget | null, focus: boolean) => {
      if (tip && node instanceof Node && tip.contains(node)) {
        clearTimeout(closing);

        return;
      }
      const trigger = candidate(node);
      if (!trigger) {
        return;
      }
      const text = trigger.dataset.tooltip ?? trigger.getAttribute("aria-label");
      if (!text) {
        return;
      }
      clearTimeout(closing);
      if (target === trigger && (tip || !focus)) {
        return;
      }
      close();
      target = trigger;
      if (focus) {
        display(trigger);
      } else {
        pending = setTimeout(() => display(trigger), 350);
      }
    };

    const hover = (event: PointerEvent) => {
      if (event.pointerType !== "touch" && !event.buttons) {
        request(event.target, false);
      }
    };

    const leave = (event: PointerEvent) => {
      const next = event.relatedTarget;
      if (!target || (next instanceof Node && (target.contains(next) || tip?.contains(next)))) {
        return;
      }
      clearTimeout(pending);
      clearTimeout(closing);
      if (tip) {
        closing = setTimeout(close, 140);
      } else {
        close();
      }
    };

    const focus = (event: FocusEvent) => {
      if (
        keyboardFocus &&
        event.target instanceof Element &&
        event.target.matches(":focus-visible")
      ) {
        request(event.target, true);
      }
    };

    const blur = (event: FocusEvent) => {
      if (event.target instanceof Node && target?.contains(event.target)) {
        close();
      }
    };

    const press = () => {
      keyboardFocus = false;
      close();
    };

    const key = (event: KeyboardEvent) => {
      keyboardFocus = [
        "Tab",
        "ArrowDown",
        "ArrowUp",
        "ArrowLeft",
        "ArrowRight",
        "Home",
        "End",
      ].includes(event.key);
      if (event.key === "Escape" && tip) {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    };

    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    document.addEventListener("pointerover", hover, options);
    document.addEventListener("pointerout", leave, options);
    document.addEventListener("pointerdown", press, options);
    document.addEventListener("focusin", focus, options);
    document.addEventListener("focusout", blur, options);
    document.addEventListener("click", close, options);
    document.addEventListener("input", close, options);
    document.addEventListener("submit", close, options);
    document.addEventListener(
      "scroll",
      () => {
        // Scrolling a sheet to reveal a control can deliver its final scroll
        // event just after pointerover. Keep that pending hover if the pointer
        // is still on the control. Always dismiss an already visible tooltip.
        if (tip || !target?.matches(":hover")) {
          close();
        }
      },
      options,
    );
    window.addEventListener("keydown", key, options);
    window.addEventListener("resize", close, options);
    window.addEventListener("blur", close, options);

    return () => {
      controller.abort();
      close();
    };
  }, []);

  return null;
}
