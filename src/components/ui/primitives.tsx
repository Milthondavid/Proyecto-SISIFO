import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { clamp, inkOn } from '../../lib/utils';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  full?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  full = false,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`btn btn--${variant} btn--${size}${full ? ' btn--full' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: 'default' | 'danger';
}

export function IconButton({
  label,
  tone = 'default',
  className = '',
  children,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`icon-btn icon-btn--${tone} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className = '',
  style,
  as: Tag = 'section',
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: 'section' | 'article' | 'div';
}) {
  return (
    <Tag className={`card ${className}`.trim()} style={style}>
      {children}
    </Tag>
  );
}

export function CardHead({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <header className="card__head">
      <div>
        <h2 className="card__title">{title}</h2>
        {subtitle ? <p className="card__sub">{subtitle}</p> : null}
      </div>
      {action ? <div className="card__action">{action}</div> : null}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
  delay = 0,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'neutral' | 'sage' | 'terra' | 'ocher';
  delay?: number;
}) {
  return (
    <div className={`stat stat--${tone} rise`} style={{ animationDelay: `${delay}ms` }}>
      <div className="stat__top">
        <span className="stat__label">{label}</span>
        {icon ? <span className="stat__icon">{icon}</span> : null}
      </div>
      <div className="stat__value">{value}</div>
      {hint ? <div className="stat__hint">{hint}</div> : null}
    </div>
  );
}

export function ProgressBar({
  value,
  color = 'var(--sage)',
  height = 8,
  track = 'var(--paper-deep)',
}: {
  value: number;
  color?: string;
  height?: number;
  track?: string;
}) {
  return (
    <div
      className="progress"
      style={{ height, background: track }}
      role="progressbar"
      aria-valuenow={Math.round(clamp(value, 0, 100))}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span
        className="progress__bar"
        style={{ width: `${clamp(value, 0, 100)}%`, background: color }}
      />
    </div>
  );
}

export function Ring({
  value,
  size = 56,
  stroke = 6,
  color = 'var(--sage)',
  track = 'var(--paper-deep)',
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
}) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = clamp(value, 0, 100);
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - filled / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring__fill"
        />
      </svg>
      {children ? <span className="ring__label">{children}</span> : null}
    </div>
  );
}

export function Pill({
  children,
  tone = 'neutral',
  color,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'sage' | 'terra' | 'ocher' | 'wine';
  color?: string;
}) {
  return (
    <span
      className={`pill pill--${tone}`}
      style={
        color
          ? {
              color: '#3e3e3b',
              background: `${color}1f`,
              boxShadow: `inset 0 0 0 1px ${color}55`,
            }
          : undefined
      }
    >
      {children}
    </span>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="segmented" role="tablist" aria-label={ariaLabel}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          className={`segmented__btn${option.value === value ? ' is-active' : ''}`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {typeof option.count === 'number' ? (
            <span className="segmented__count">{option.count}</span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty__icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function EmojiChoice({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="choice-grid choice-grid--emoji">
      {options.map((emoji) => (
        <button
          key={emoji}
          type="button"
          className={`choice choice--emoji${value === emoji ? ' is-active' : ''}`}
          onClick={() => onChange(emoji)}
          aria-label={`Elegir ${emoji}`}
          aria-pressed={value === emoji}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

export function ColorChoice({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="choice-row">
      {options.map((color) => (
        <button
          key={color}
          type="button"
          className={`swatch${value === color ? ' is-active' : ''}`}
          style={{ background: color, color: inkOn(color) }}
          onClick={() => onChange(color)}
          aria-label={`Elegir color ${color}`}
          aria-pressed={value === color}
        >
          {value === color ? <Check size={14} strokeWidth={3} /> : null}
        </button>
      ))}
    </div>
  );
}
