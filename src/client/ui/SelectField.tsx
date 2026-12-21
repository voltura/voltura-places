import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

// Keep the native single-select and its platform picker. The chevron shares
// the field's center line and leaves the entire surface clickable.
export function SelectField(props: ComponentProps<"select">) {
  return (
    <span className="select-field">
      <select {...props} />
      <ChevronDown size={24} aria-hidden="true" />
    </span>
  );
}
