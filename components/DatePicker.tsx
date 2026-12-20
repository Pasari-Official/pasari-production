"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

interface DatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}

const MONTHS_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function parseIso(iso: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (m) return { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

function formatDisplay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return "Pilih tanggal";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Modern PASARI-themed calendar date picker replacing native OS date inputs. */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  ariaLabel = "Pilih tanggal",
  className = "",
  disabled = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const initial = parseIso(value || min || "");
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const cells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: Array<{ day: number | null; iso: string }> = [];
    for (let i = 0; i < firstDay; i++) items.push({ day: null, iso: `empty-${i}` });
    for (let d = 1; d <= totalDays; d++) {
      items.push({ day: d, iso: toIso(viewYear, viewMonth, d) });
    }
    return items;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const today = new Date();
  const todayIso = toIso(today.getFullYear(), today.getMonth(), today.getDate());
  const canSelectToday = (!min || todayIso >= min) && (!max || todayIso <= max);

  const toggleOpen = () => {
    if (disabled) return;
    if (!open) {
      const p = parseIso(value || min || "");
      setViewYear(p.year);
      setViewMonth(p.month);
    }
    setOpen((prev) => !prev);
  };

  return (
    <div ref={rootRef} className={`date-picker ${className}`}>
      <button
        type="button"
        className="date-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={toggleOpen}
      >
        <CalendarDays size={15} className="date-trigger-icon" />
        <span className="date-trigger-label">{formatDisplay(value)}</span>
      </button>

      {open && (
        <div className="date-popover" role="dialog" aria-label="Kalender">
          <div className="date-header">
            <button
              type="button"
              className="date-nav-btn"
              onClick={prevMonth}
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft size={15} />
            </button>
            <b>
              {MONTHS_ID[viewMonth]} {viewYear}
            </b>
            <button
              type="button"
              className="date-nav-btn"
              onClick={nextMonth}
              aria-label="Bulan berikutnya"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="date-weekdays">
            {DAYS_ID.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="date-grid">
            {cells.map((cell) => {
              if (cell.day === null) {
                return <span key={cell.iso} className="date-empty" />;
              }
              const outOfRange = Boolean((min && cell.iso < min) || (max && cell.iso > max));
              const selected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={outOfRange}
                  className={`date-day ${selected ? "is-selected" : ""} ${isToday ? "is-today" : ""}`}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {canSelectToday && (
            <div className="date-footer">
              <button
                type="button"
                className="date-today-btn"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
              >
                Hari ini
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
