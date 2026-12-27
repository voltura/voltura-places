import { useLayoutEffect, useRef, useState } from "react";
import { dismissPopup } from "../ui/dismissPopup";
import { useOverlayScrollLock } from "../ui/useOverlayScrollLock";
import type { Message } from "../foundation/i18n";
import type { LibraryCount } from "../../shared/families";
import {
  MapPin,
  Route,
  Check,
  ChevronDown,
  LockKeyhole,
  Users,
  Plus,
  UserPlus,
  Settings2,
} from "lucide-react";

type Translate = (key: Message) => string;

function countDescription(count: LibraryCount | undefined, t: Translate, matching?: LibraryCount) {
  if (!count) {
    return t("unknownLibraryCount");
  }
  if (matching && (count.places || count.routes)) {
    return (["places", "routes"] as const)
      .filter((kind) => count[kind] > 0)
      .map((kind) =>
        t(
          count[kind] === 1
            ? kind === "places"
              ? "matchingPlaceOne"
              : "matchingRouteOne"
            : kind === "places"
              ? "matchingPlacesCount"
              : "matchingRoutesCount",
        )
          .replace("{matching}", String(matching[kind]))
          .replace("{total}", String(count[kind])),
      )
      .join(" · ");
  }
  const places =
    count.places === 1
      ? t("placeCountOne")
      : t("placeCountMany").replace("{count}", String(count.places));
  const routes =
    count.routes === 1
      ? t("routeCountOne")
      : t("routeCountMany").replace("{count}", String(count.routes));

  return places + " · " + routes;
}

function LibraryTotals({
  count,
  matching,
  description,
}: {
  count?: LibraryCount;
  matching?: LibraryCount;
  description: string;
}) {
  const format = (kind: keyof LibraryCount) =>
    matching && count?.[kind] ? String(matching[kind]) + " / " + count[kind] : count?.[kind];

  return (
    <small className="library-totals" aria-hidden="true" data-tooltip={description}>
      {count ? (
        <>
          <b>
            <MapPin size={17} />
            {format("places")}
          </b>
          <b>
            <Route size={17} />
            {format("routes")}
          </b>
        </>
      ) : (
        "—"
      )}
    </small>
  );
}

export function LibrarySelector({
  totals,
  highlight,
  t,
  value,
  privateValue,
  privateLabel,
  label,
  matching,
  memberLabel,
  manageGroupLabel,
  onManageGroup,
  groups,
  onChange,
  open,
  placement,
  onOpenChange,
  createGroupLabel,
  onCreateGroup,
  joinGroupLabel,
  onJoinGroup,
}: {
  totals: ReadonlyMap<string, LibraryCount>;
  highlight: boolean;
  t: Translate;
  value: string;
  privateValue: string;
  privateLabel: string;
  label: string;
  matching?: LibraryCount;
  memberLabel?: string;
  manageGroupLabel: string;
  onManageGroup?: () => void;
  groups: { value: string; label: string }[];
  onChange: (value: string) => void;
  open: boolean;
  placement: "selector" | "dock";
  onOpenChange: (open: boolean) => void;
  createGroupLabel: string;
  onCreateGroup: () => void;
  joinGroupLabel: string;
  onJoinGroup: () => void;
}) {
  const [discovered, setDiscovered] = useState(false);
  useLayoutEffect(() => {
    if (open || value !== privateValue) {
      setDiscovered(true);
    }
  }, [open, value, privateValue]);
  const count = totals.get(value);
  const countLabel = countDescription(count, t, matching);
  const hint = highlight && !discovered && !open;
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const menuId = "library-options";
  const text = useRef<HTMLSpanElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [inlineMembers, setInlineMembers] = useState(false);
  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    const button =
      placement === "dock"
        ? document.querySelector<HTMLButtonElement>("button.save-destination")!
        : trigger.current!;
    if (placement === "selector") {
      button.scrollIntoView({ block: "nearest" });
      const dockHeight = document.querySelector(".save-dock")?.getBoundingClientRect().height ?? 0;
      if (button.getBoundingClientRect().bottom > innerHeight - dockHeight - 160) {
        button.scrollIntoView({ block: "start" });
      }
    }

    const sizeMenu = () => {
      const rect = button.getBoundingClientRect();
      if (placement === "dock") {
        root.current?.style.setProperty("--library-dock-bottom", `${innerHeight - rect.top + 6}px`);
        root.current?.style.setProperty("--library-dock-left", `${rect.left}px`);
        root.current?.style.setProperty("--library-dock-width", `${rect.width}px`);
        root.current?.style.setProperty("--library-dock-space", `${Math.max(0, rect.top - 22)}px`);
      }
      root.current?.style.setProperty("--library-menu-top", `${rect.bottom}px`);
    };

    sizeMenu();
    const menu = options.current;
    const selected = menu?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (menu && selected) {
      selected.focus({ preventScroll: true });
      const option = selected.getBoundingClientRect();
      const visible = menu.getBoundingClientRect();
      if (option.bottom > visible.bottom) {
        menu.scrollTop += option.bottom - visible.bottom;
      } else if (option.top < visible.top) {
        menu.scrollTop += option.top - visible.top;
      }
    }

    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        !root.current?.contains(event.target) &&
        !event.target.closest("button.save-destination")
      ) {
        dismissPopup(event, () => {
          onOpenChange(false);
          button.focus({ preventScroll: true });
        });
      }
    };

    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
        button.focus({ preventScroll: true });
      }
    };

    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", sizeMenu);
    window.addEventListener("scroll", sizeMenu, { passive: true });

    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", sizeMenu);
      window.removeEventListener("scroll", sizeMenu);
    };
  }, [open, placement, onOpenChange]);

  useOverlayScrollLock(options, open);

  const focusTrigger = () => {
    const button =
      placement === "dock"
        ? document.querySelector<HTMLButtonElement>("button.save-destination")
        : trigger.current;
    button?.focus({ preventScroll: true });
  };

  const selected = groups.find((group) => group.value === value)?.label ?? privateLabel;
  const Icon = value !== privateValue ? Users : LockKeyhole;
  useLayoutEffect(() => {
    if (!memberLabel) {
      setInlineMembers(false);

      return;
    }

    const measure = () => {
      if (text.current && probe.current) {
        setInlineMembers(probe.current.getBoundingClientRect().width <= text.current.clientWidth);
      }
    };

    const observer = new ResizeObserver(measure);
    observer.observe(text.current!);
    observer.observe(probe.current!);
    measure();

    return () => observer.disconnect();
  }, [selected, memberLabel]);

  return (
    <div
      ref={root}
      className="library-selector"
      onBlur={(event) => {
        // Safari clears focus before a tapped button receives its click. A null
        // destination must not unmount that option; outside presses close above.
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget) &&
          !(
            event.relatedTarget instanceof Element &&
            event.relatedTarget.closest("button.save-destination")
          )
        ) {
          onOpenChange(false);
        }
      }}
    >
      <button
        ref={trigger}
        className="library-selector-label"
        data-highlight={hint || undefined}
        data-tooltip={hint ? t("sharedItemsHint") : undefined}
        onAnimationEnd={(event) => {
          if (event.animationName === "library-pulse") {
            setDiscovered(true);
          }
        }}
        aria-label={label}
        aria-description={[selected, countLabel, memberLabel, hint && t("sharedItemsHint")]
          .filter(Boolean)
          .join(" · ")}
        aria-controls={open && placement === "selector" ? menuId : undefined}
        aria-expanded={open && placement === "selector"}
        onClick={() => onOpenChange(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            onOpenChange(true);
          }
        }}
      >
        <Icon size={22} aria-hidden="true" />
        <span ref={text} className="library-selector-text" data-members-inline={inlineMembers}>
          <span className="library-selector-name">{selected}</span>
          {memberLabel && (
            <>
              <small className="library-selector-members">
                <span className="library-member-separator" aria-hidden="true">
                  ·{" "}
                </span>
                {memberLabel}
              </small>
              <span ref={probe} className="library-selector-probe" aria-hidden="true">
                {selected}
                <small>· {memberLabel}</small>
              </span>
            </>
          )}
        </span>
        <LibraryTotals count={count} matching={matching} description={countLabel} />
        <span className="library-chevron" aria-hidden="true">
          <ChevronDown size={20} />
        </span>
      </button>
      {open && (
        <div
          ref={options}
          id={menuId}
          className={`library-options${placement === "dock" ? " library-options-up" : ""}`}
          role="group"
          aria-label={label}
          onKeyDown={(event) => {
            const buttons = [...event.currentTarget.querySelectorAll("button")];
            const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
            let next: number;
            if (event.key === "ArrowDown") {
              next = (index + 1) % buttons.length;
            } else if (event.key === "ArrowUp") {
              next = (index - 1 + buttons.length) % buttons.length;
            } else if (event.key === "Home") {
              next = 0;
            } else if (event.key === "End") {
              next = buttons.length - 1;
            } else {
              return;
            }
            event.preventDefault();
            buttons[next]?.focus();
          }}
        >
          {[{ value: privateValue, label: privateLabel }, ...groups].map((group) => {
            const count = totals.get(group.value);
            const description = countDescription(count, t);
            const OptionIcon = group.value === privateValue ? LockKeyhole : Users;

            return (
              <button
                key={group.value}
                className="library-option library-choice"
                aria-description={description}
                aria-pressed={group.value === value}
                onClick={() => {
                  onChange(group.value);
                  onOpenChange(false);
                  focusTrigger();
                }}
              >
                <OptionIcon size={22} aria-hidden="true" />
                <span>{group.label}</span>
                <LibraryTotals count={count} description={description} />
                {group.value === value && <Check size={20} aria-hidden="true" />}
              </button>
            );
          })}
          {onManageGroup && (
            <button
              className="library-option"
              onClick={() => {
                focusTrigger();
                onOpenChange(false);
                onManageGroup();
              }}
            >
              <Settings2 size={22} aria-hidden="true" />
              <span>{manageGroupLabel}</span>
            </button>
          )}
          <button
            className="library-option"
            onClick={() => {
              focusTrigger();
              onOpenChange(false);
              onCreateGroup();
            }}
          >
            <Plus size={22} aria-hidden="true" />
            <span>{createGroupLabel}</span>
          </button>
          <button
            className="library-option"
            onClick={() => {
              focusTrigger();
              onOpenChange(false);
              onJoinGroup();
            }}
          >
            <UserPlus size={22} aria-hidden="true" />
            <span>{joinGroupLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
