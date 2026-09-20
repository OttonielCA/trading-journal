"use client";

import { useState } from "react";
import type { Option } from "@/lib/options";

/**
 * Chip selector for onboarding. Writes selections as hidden inputs (one per
 * value, so a value containing a comma survives) and can mix in free-text
 * values. Single-select behaves like a segmented control.
 */
export default function OptionChips({
  name,
  options,
  defaultValue = [],
  multiple = false,
  allowCustom = false,
  placeholder = "Add your own…",
}: {
  name: string;
  options: Option[];
  defaultValue?: string[];
  multiple?: boolean;
  allowCustom?: boolean;
  placeholder?: string;
}) {
  const [selected, setSelected] = useState<string[]>(defaultValue);
  const [custom, setCustom] = useState("");

  const knownLabels = new Map(options.map((o) => [o.value, o.label]));
  const customSelected = selected.filter((v) => !knownLabels.has(v));

  function toggle(value: string) {
    setSelected((prev) => {
      if (!multiple) return prev.includes(value) ? [] : [value];
      return prev.includes(value)
        ? prev.filter((v) => v !== value)
        : [...prev, value];
    });
  }

  function addCustom() {
    const value = custom.trim();
    if (!value) return;
    setSelected((prev) =>
      multiple ? (prev.includes(value) ? prev : [...prev, value]) : [value]
    );
    setCustom("");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected.includes(option.value)}
            data-active={selected.includes(option.value)}
            onClick={() => toggle(option.value)}
            className="chip min-h-9"
          >
            {option.label}
          </button>
        ))}
        {customSelected.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed
            data-active
            onClick={() => toggle(value)}
            className="chip min-h-9"
          >
            {value}
          </button>
        ))}
      </div>

      {allowCustom && (
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder={placeholder}
            className="field min-h-10 text-sm"
          />
          <button
            type="button"
            onClick={addCustom}
            className="btn min-h-10 shrink-0"
          >
            Add
          </button>
        </div>
      )}

      {multiple ? (
        selected.map((value) => (
          <input key={value} type="hidden" name={name} value={value} />
        ))
      ) : (
        <input type="hidden" name={name} value={selected[0] ?? ""} />
      )}
    </div>
  );
}
