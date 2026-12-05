import type { ReactNode } from 'react';
import { formatMoney } from '../../lib/utils';

export interface MonthBars {
  label: string;
  income: number;
  expense: number;
}

export function BarChart({
  data,
  currency,
  height = 200,
}: {
  data: MonthBars[];
  currency: string;
  height?: number;
}) {
  const max = Math.max(1, ...data.flatMap((item) => [item.income, item.expense]));
  const barArea = height - 34;
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  return (
    <div className="barchart">
      <div className="barchart__legend">
        <span className="legend-item">
          <i style={{ background: 'var(--sage)' }} /> Ingresos
        </span>
        <span className="legend-item">
          <i style={{ background: 'var(--terra)' }} /> Gastos
        </span>
      </div>
      <div className="barchart__plot" style={{ height }}>
        <div className="barchart__grid" style={{ bottom: 23, top: 11 }} aria-hidden="true">
          {ticks.map((tick) => (
            <div key={tick} className="barchart__gridline">
              <span>{formatMoney(Math.round(max * tick), currency)}</span>
            </div>
          ))}
        </div>
        <div className="barchart__groups" style={{ bottom: 0 }}>
          {data.map((item) => (
            <div className="barchart__group" key={item.label}>
              <div className="barchart__pair">
                <div
                  className="barchart__bar barchart__bar--income"
                  style={{ height: `${Math.max((item.income / max) * barArea, 2)}px` }}
                  title={`Ingresos: ${formatMoney(item.income, currency)}`}
                />
                <div
                  className="barchart__bar barchart__bar--expense"
                  style={{ height: `${Math.max((item.expense / max) * barArea, 2)}px` }}
                  title={`Gastos: ${formatMoney(item.expense, currency)}`}
                />
              </div>
              <span className="barchart__label">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface DonutSlice {
  name: string;
  value: number;
  color: string;
}

export function Donut({
  data,
  currency,
  centerLabel = 'Gastos',
}: {
  data: DonutSlice[];
  currency: string;
  centerLabel?: string;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const size = 184;
  const stroke = 22;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut">
      <div className="donut__chart" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--paper-deep)"
            strokeWidth={stroke}
          />
          {total > 0 &&
            data.map((slice) => {
              const length = (slice.value / total) * circumference;
              const dash = `${Math.max(length - 2, 0)} ${circumference - Math.max(length - 2, 0)}`;
              const element = (
                <circle
                  key={slice.name}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={stroke}
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                >
                  <title>{`${slice.name}: ${formatMoney(slice.value, currency)}`}</title>
                </circle>
              );
              offset += length;
              return element;
            })}
        </svg>
        <div className="donut__center">
          <span>{centerLabel}</span>
          <strong>{formatMoney(total, currency)}</strong>
        </div>
      </div>
      <ul className="donut__legend">
        {data.map((slice) => (
          <li key={slice.name}>
            <i style={{ background: slice.color }} />
            <span className="donut__name">{slice.name}</span>
            <span className="donut__value">{formatMoney(slice.value, currency)}</span>
            <span className="donut__pct">
              {total > 0 ? Math.round((slice.value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MiniBars({ data }: { data: MonthBars[] }) {
  const max = Math.max(1, ...data.flatMap((item) => [item.income, item.expense]));
  return (
    <div className="minibars">
      {data.map((item) => (
        <div className="minibars__group" key={item.label}>
          <div className="minibars__pair">
            <div
              className="minibars__bar minibars__bar--income"
              style={{ height: `${Math.max((item.income / max) * 100, 4)}%` }}
            />
            <div
              className="minibars__bar minibars__bar--expense"
              style={{ height: `${Math.max((item.expense / max) * 100, 4)}%` }}
            />
          </div>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ChartNote({ children }: { children: ReactNode }) {
  return <p className="chart-note">{children}</p>;
}
