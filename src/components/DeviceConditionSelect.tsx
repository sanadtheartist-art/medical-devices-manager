import { DEVICE_CONDITION_OPTIONS } from '../utils/devices.ts';

export function DeviceConditionSelect({
  value,
  onChange,
  className,
  required = false,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  className: string;
  required?: boolean;
  ariaLabel?: string;
}) {
  const isLegacyValue =
    value !== '' && !DEVICE_CONDITION_OPTIONS.some((condition) => condition === value);

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
      required={required}
      aria-label={ariaLabel}
    >
      <option value="">اختر حالة الجهاز</option>
      {isLegacyValue && (
        <option value={value} disabled>
          الحالة الحالية: {value} — اختر إحدى الحالتين
        </option>
      )}
      {DEVICE_CONDITION_OPTIONS.map((condition) => (
        <option key={condition} value={condition}>
          {condition}
        </option>
      ))}
    </select>
  );
}
