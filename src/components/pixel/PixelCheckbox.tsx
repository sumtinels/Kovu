interface PixelCheckboxProps {
  checked: boolean;
  onChange: () => void;
  label: string;
}

export function PixelCheckbox({ checked, onChange, label }: PixelCheckboxProps) {
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChange();
    }
  }

  return (
    <span className="pixel-checkbox-row">
      <span
        role="checkbox"
        aria-checked={checked}
        aria-label={label}
        tabIndex={0}
        onClick={onChange}
        onKeyDown={handleKeyDown}
        className={checked ? "pixel-checkbox pixel-checkbox--checked" : "pixel-checkbox"}
      />
      <span className={checked ? "pixel-checkbox-label--done" : "pixel-checkbox-label"}>{label}</span>
    </span>
  );
}
