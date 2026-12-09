import {
  useState,
  useRef,
  type InputHTMLAttributes,
  type ChangeEvent,
} from "react";
import { FormField } from "./FormField";
import {
  formatThousandInput,
  unformatThousandInput,
  calculateCursorPosition,
} from "../../utils/formatters";

export interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange"
> {
  label: string;
  id: string;
  hint?: string;
  required?: boolean;
  optional?: boolean;
  formatThousand?: boolean;
  onChange?: (e: { target: { value: string; name?: string } }) => void;
}

export function TextField({
  label,
  id,
  hint,
  required,
  optional,
  className = "",
  type,
  formatThousand,
  value,
  defaultValue,
  onChange,
  ...inputProps
}: TextFieldProps) {
  const safeId = (id ?? "").toLowerCase();
  const isYearField =
    safeId.includes("year") ||
    safeId.includes("yr") ||
    Boolean(inputProps.name?.toLowerCase().includes("year"));

  const isDecimalDimensionOrCoord =
    safeId.includes("length") ||
    safeId.includes("width") ||
    safeId.includes("panjang") ||
    safeId.includes("lebar") ||
    safeId.includes("gt") ||
    safeId.includes("tonnage") ||
    safeId.includes("lat") ||
    safeId.includes("lng") ||
    safeId.includes("coord") ||
    Boolean(inputProps.name?.toLowerCase().includes("length")) ||
    Boolean(inputProps.name?.toLowerCase().includes("width")) ||
    Boolean(inputProps.name?.toLowerCase().includes("gt"));

  const shouldFormat =
    formatThousand ??
    (type === "number" && !isYearField && !isDecimalDimensionOrCoord);

  const inputRef = useRef<HTMLInputElement>(null);

  const isControlled = value !== undefined;
  const [uncontrolledVal, setUncontrolledVal] = useState(() =>
    defaultValue !== undefined ? String(defaultValue) : "",
  );

  const rawCurrentValue = isControlled ? value : uncontrolledVal;
  const displayValue = shouldFormat
    ? formatThousandInput(rawCurrentValue as string | number)
    : (rawCurrentValue ?? "");

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!shouldFormat) {
      if (!isControlled) {
        setUncontrolledVal(e.target.value);
      }
      onChange?.(e);
      return;
    }

    const rawInput = e.target.value;
    const oldCursor = e.target.selectionStart ?? rawInput.length;
    const rawVal = unformatThousandInput(rawInput);
    const newFormatted = formatThousandInput(rawInput);

    if (!isControlled) {
      setUncontrolledVal(rawVal);
    }

    requestAnimationFrame(() => {
      if (inputRef.current) {
        const nextCursor = calculateCursorPosition(
          rawInput,
          newFormatted,
          oldCursor,
        );
        inputRef.current.setSelectionRange(nextCursor, nextCursor);
      }
    });

    onChange?.({
      target: {
        value: rawVal,
        name: inputProps.name,
      },
    });
  };

  return (
    <FormField
      label={label}
      htmlFor={id}
      hint={hint}
      required={required}
      optional={optional}
    >
      <input
        ref={inputRef}
        id={id}
        required={required}
        type={shouldFormat ? "text" : type}
        inputMode={shouldFormat ? "decimal" : inputProps.inputMode}
        value={displayValue}
        onChange={handleChange}
        className={`w-full h-[44px] border border-[#d9dee8] dark:border-[#2a3753] bg-white dark:bg-[#0f1729] rounded-lg px-3.5 text-sm text-[#0f172a] dark:text-[#e8edf7] placeholder:text-[#94a0b8] dark:placeholder:text-[#6b7a96] focus:outline-none focus:border-[#2563eb] dark:focus:border-[#5b94ff] focus:ring-2 focus:ring-[#2563eb]/15 transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
        {...inputProps}
      />
    </FormField>
  );
}
