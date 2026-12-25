import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useDelayGroup,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole,
  type Placement,
} from '@floating-ui/react';
import { useState, type CSSProperties, type ReactNode } from 'react';

type ToolProps = {
  label: string;
  keys?: string;
  icon: ReactNode;
  pressed?: boolean;
  disabled?: boolean;
  small?: boolean;
  side?: Placement;
  onClick: () => void;
};

/** Nút chỉ có hình. Rê chuột hoặc Tab tới thì hiện tên và phím tắt. */
export function Tool({ label, keys, icon, pressed, disabled, small, side = 'top', onClick }: ToolProps) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: side,
    middleware: [offset(6), flip(), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  });
  // Đã hiện một cái tên rồi thì rê sang nút bên cạnh sẽ hiện ngay, không phải chờ
  const { delay } = useDelayGroup(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { delay, move: false, mouseOnly: true }),
    useFocus(context),
    useDismiss(context, { referencePress: true }),
    useRole(context, { role: 'label' }),
  ]);
  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        className={small ? 'cong-cu cong-cu--nho' : 'cong-cu'}
        aria-pressed={pressed}
        disabled={disabled}
        {...getReferenceProps({ onClick })}
        aria-label={label}
      >
        {icon}
      </button>
      {open && (
        <FloatingPortal>
          <div ref={refs.setFloating} className="ten" style={floatingStyles} {...getFloatingProps()}>
            {label}
            {keys && <kbd>{keys}</kbd>}
          </div>
        </FloatingPortal>
      )}
    </>
  );
}

type SliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Bấm đúp thì về số này. */
  rest: number;
  show: (value: number) => string;
  onChange: (value: number) => void;
};

export function Slider({ label, value, min, max, step, rest, show, onChange }: SliderProps) {
  return (
    <label className="truot" title="Bấm đúp để trả về như cũ">
      <span>{label}</span>
      <output>{show(value)}</output>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={show(value)}
        style={{ '--day': (value - min) / (max - min) } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
        onDoubleClick={() => onChange(rest)}
      />
    </label>
  );
}

type TilesProps<T extends string> = {
  name: string;
  legend: string;
  options: { value: T; label: string; art?: ReactNode }[];
  value: T;
  /** Số ô trên một hàng. */
  across: number;
  onChange: (value: T) => void;
};

/** Nhóm radio, mỗi lựa chọn là một ô có hình mẫu. */
export function Choices<T extends string>({ name, legend, options, value, across, onChange }: TilesProps<T>) {
  return (
    <fieldset className="o-chon" style={{ '--so-o': across } as CSSProperties}>
      <legend>{legend}</legend>
      {options.map((option) => (
        <label key={option.value} data-art={Boolean(option.art) || undefined}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.art}
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
