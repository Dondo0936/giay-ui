import type { CSSProperties } from 'react';
import './segmented.css';

type Props<T extends string | number> = {
  name: string;
  /** Tên của cả nhóm, cho trình đọc màn hình. */
  label?: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
};

/** Nhóm radio thật, có nền trượt. Phím mũi tên và trình đọc màn hình chạy như radio thường. */
export function Segmented<T extends string | number>({ name, label, options, value, onChange }: Props<T>) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <div
      className="chon"
      role={label && 'radiogroup'}
      aria-label={label}
      style={{ '--so-o': options.length, '--o': index } as CSSProperties}
    >
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            id={`${name}-${option.value}`}
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}
