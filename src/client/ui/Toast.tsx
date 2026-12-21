import { DialogLayer } from "./DialogLayer";
import { Check, CircleAlert, LoaderCircle, X } from "lucide-react";

export function Toast({
  text,
  error,
  busy,
  closeLabel,
  onClose,
}: {
  text: string;
  error?: boolean;
  busy?: boolean;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <DialogLayer>
      <div className={`toast ${error ? "error-toast" : ""}`} role={error ? "alert" : "status"}>
        {error ? (
          <CircleAlert size={20} />
        ) : busy ? (
          <LoaderCircle className="spin" size={20} aria-hidden="true" />
        ) : (
          <Check size={20} />
        )}
        <span>{text}</span>
        <button className="icon-button" aria-label={closeLabel} onClick={onClose}>
          <X size={17} />
        </button>
      </div>
    </DialogLayer>
  );
}
