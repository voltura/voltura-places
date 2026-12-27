import { useState } from "react";
import { FolderPlus, Folders, Plus, Check } from "lucide-react";
import { Sheet } from "../ui/Sheet";
import { libraryErrorMessage, type Message } from "../foundation/i18n";
import {
  collectionsSchema,
  collectionName,
  collectionKey,
  uniqueCollectionNames,
} from "../../shared/model";

type Props = {
  t: (key: Message) => string;
  names: string[];
  selected: string[];
  onSave: (names: string[], original: string[]) => Promise<void>;
};

export function CollectionPicker(props: Props) {
  const { t, selected } = props;
  const [open, setOpen] = useState(false);
  const Icon = selected.length ? Folders : FolderPlus;

  return (
    <>
      <button className="collection-trigger" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Icon size={18} />
        <span>{t(selected.length ? "collections" : "collectionAccess")}</span>
        {selected.length > 0 && <bdi>{selected.join(" · ")}</bdi>}
      </button>
      {open && <Choose {...props} close={() => setOpen(false)} />}
    </>
  );
}

function Choose({ t, names, selected, onSave, close }: Props & { close: () => void }) {
  const [original] = useState(selected);
  const [chosen, setChosen] = useState(original);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Message | null>(null);
  const options = uniqueCollectionNames([...chosen, ...names]);

  const withInput = () => {
    if (!input.trim()) {
      return chosen;
    }
    const name = collectionName.parse(input.normalize());
    const existing = options.find((n) => collectionKey(n) === collectionKey(name));

    return uniqueCollectionNames([...chosen, existing ?? name]);
  };

  const add = () => {
    try {
      const next = withInput();
      if (next.length > 16) {
        throw new Error();
      }
      setChosen(next);
      setInput("");
      setError(null);
    } catch {
      setError("collectionLimit");
    }
  };

  const save = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(collectionsSchema.parse(withInput()), original);
      close();
    } catch (e) {
      setError(
        libraryErrorMessage(
          e,
          e instanceof Error && e.name === "ZodError" ? "collectionLimit" : "storageFailure",
        ),
      );
      setBusy(false);
    }
  };

  return (
    <Sheet
      title={t("collections")}
      closeLabel={t("close")}
      onClose={close}
      footer={
        <button className="button primary" disabled={busy} onClick={() => void save()}>
          {t("saveCollections")}
        </button>
      }
    >
      <div className="stack">
        <p>{t("collectionHint")}</p>
        <form
          className="new-collection"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input
            aria-label={t("newCollection")}
            placeholder={t("newCollection")}
            maxLength={40}
            value={input}
            disabled={busy}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            className="icon-button"
            disabled={!input.trim() || busy}
            aria-label={t("newCollection")}
          >
            <Plus />
          </button>
        </form>
        {error && (
          <p role="alert" className="error">
            {t(error)}
          </p>
        )}
        <div className="collection-options">
          {options.map((name) => {
            const checked = chosen.includes(name);

            return (
              <button
                key={name}
                aria-pressed={checked}
                disabled={busy}
                onClick={() => {
                  if (!checked && chosen.length >= 16) {
                    setError("collectionLimit");

                    return;
                  }
                  setError(null);
                  setChosen(checked ? chosen.filter((n) => n !== name) : [...chosen, name]);
                }}
              >
                <bdi>{name}</bdi>
                {checked && <Check size={18} />}
              </button>
            );
          })}
        </div>
        <p className="muted small">{t("privateCollections")}</p>
      </div>
    </Sheet>
  );
}
