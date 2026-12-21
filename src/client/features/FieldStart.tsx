import { ChevronDown, ChevronRight, Compass, LocateFixed, MapPin, Route } from "lucide-react";
import type { Message } from "../foundation/i18n";
import { Sheet } from "../ui/Sheet";
import { InstallPlaces } from "./InstallPlaces";

export function TrailMark() {
  return (
    <svg className="trail-art" viewBox="0 0 320 110" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1" opacity=".18">
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            transform={"translate(" + -i * 10 + "," + -i * 6 + ")"}
            d="M-20 102 Q39 70 66 40 T157 6 Q186 3 199 -25"
          />
        ))}
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            transform={"translate(" + i * 10 + "," + i * 6 + ")"}
            d="M151 130 C168 64 244 111 273 70 S317 51 334 27"
          />
        ))}
      </g>
      <path
        className="trail-track"
        d="M54 91 C92 89 99 32 156 56 S201 13 236 28 Q250 34 266 26"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeDasharray="4 7"
        strokeLinecap="round"
      />
      <MapPin
        x="33"
        y="61"
        size={30}
        fill="currentColor"
        stroke="var(--surface)"
        strokeWidth={1.5}
      />
      <MapPin
        x="256"
        y="-3"
        size={30}
        fill="currentColor"
        stroke="var(--surface)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

function ExampleLink({ t, language }: { t: (key: Message) => string; language: string }) {
  return (
    <a className="example-link link-highlight" href={"/?sample=1&lang=" + language}>
      <Compass size={19} aria-hidden="true" />
      <span>{t("exploreExamples")}</span>
      <ChevronRight size={17} aria-hidden="true" />
    </a>
  );
}

type Actions = {
  language: "en" | "sv";
  t: (key: Message) => string;
  disabled: boolean;
  pin: (button: HTMLButtonElement) => void;
  track: () => void;
};

export function FieldStart({
  t,
  disabled,
  pin,
  track,
  save,
  language,
  chooseLanguage,
  close,
  account,
}: Actions & {
  save: () => void;
  chooseLanguage: (language: "en" | "sv") => void;
  close: () => void;
  account: () => void;
}) {
  return (
    <Sheet
      title={t("accountChoiceTitle")}
      className="field-intro"
      headerActions={
        <label className="onboarding-language">
          <img
            className="language-flag"
            src={language === "sv" ? "/flags/se.svg" : "/flags/gb.svg"}
            width="24"
            height="18"
            alt=""
          />
          <span aria-hidden="true" lang={language}>
            {language === "sv" ? "Svenska" : "English"}
          </span>
          <ChevronDown size={24} aria-hidden="true" />
          <select
            name="language"
            aria-label={t("language")}
            data-tooltip={t("language")}
            value={language}
            onChange={(event) => chooseLanguage(event.target.value === "sv" ? "sv" : "en")}
          >
            <option value="en" lang="en">
              English
            </option>
            <option value="sv" lang="sv">
              Svenska
            </option>
          </select>
        </label>
      }
      closeLabel={t("close")}
      onClose={close}
    >
      <div className="stack onboarding-steps">
        <div className="intro-banner">
          <h3>
            {t("startSave")}
            <br />
            {t("startReturn")}
          </h3>
          <TrailMark />
        </div>
        <div className="start-actions">
          <button
            className="button outline"
            disabled={disabled}
            onClick={() => {
              close();
              save();
            }}
          >
            <LocateFixed />
            {t("saveHere")}
            <ChevronRight />
          </button>
          <button
            className="button outline"
            disabled={disabled}
            onClick={(e) => {
              close();
              pin(e.currentTarget);
            }}
          >
            <MapPin />
            {t("dropPin")}
            <ChevronRight />
          </button>
          <button
            className="button outline"
            disabled={disabled}
            onClick={() => {
              close();
              track();
            }}
          >
            <Route />
            {t("trackRoute")}
            <ChevronRight />
          </button>
        </div>
        <ExampleLink t={t} language={language} />
        <section className="onboarding-step stack" aria-label={t("accountChoiceAccount")}>
          <p className="onboarding-account-help">{t("accountChoiceBody")}</p>
          <button className="button primary" data-tooltip={t("guestHint")} onClick={close}>
            {t("continueGuest")}
          </button>
          <button
            className="button outline"
            data-tooltip={t("accountIntro")}
            onClick={() => {
              close();
              account();
            }}
          >
            {t("signInOrCreate")}
          </button>
        </section>
        <InstallPlaces t={t} firstUse />
      </div>
    </Sheet>
  );
}

export function EmptyActions({ t, pin, disabled, track, language }: Actions) {
  return (
    <>
      <TrailMark />
      <div className="empty-options">
        <button
          className="button outline"
          disabled={disabled}
          onClick={(e) => pin(e.currentTarget)}
        >
          <MapPin size={20} />
          {t("dropPin")}
        </button>
        <button className="button outline empty-track-route" disabled={disabled} onClick={track}>
          <Route size={20} />
          {t("trackRoute")}
        </button>
      </div>
      <ExampleLink t={t} language={language} />
    </>
  );
}
