import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Icon } from './Icon';

export interface SearchOption {
  value: string;
  label: string;
  searchText?: string;
}

interface SearchSelectProps {
  id?: string;
  ariaLabel: string;
  value: string;
  options: SearchOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  footerAction?: { label: string; onClick: () => void };
}

export function SearchSelect({
  id,
  ariaLabel,
  value,
  options,
  placeholder = 'Cari atau pilih...',
  onChange,
  footerAction,
}: SearchSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.value} ${opt.searchText ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectOption = (opt: SearchOption) => {
    onChange(opt.value);
    setOpen(false);
    setQuery('');
  };

  const displayValue = open ? query : (selectedOption?.label ?? '');

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter' && open) {
      e.preventDefault();
      const target = filtered[activeIndex];
      if (target) selectOption(target);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setQuery('');
    }
  };

  return (
    <div ref={rootRef} className="combo">
      <input
        id={id}
        type="text"
        className="form-control"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        placeholder={selectedOption ? selectedOption.label : placeholder}
        value={displayValue}
        onFocus={() => {
          setOpen(true);
          setQuery('');
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          if (!open) setOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />

      {open && (
        <div id={listId} className="combo-list" role="listbox" aria-label={ariaLabel}>
          {filtered.length === 0 ? (
            <div className="combo-empty">Tidak ada hasil.</div>
          ) : (
            filtered.map((opt, idx) => (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={opt.value === value}
                className={`combo-item${idx === activeIndex ? ' active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectOption(opt);
                }}
              >
                {opt.label}
              </button>
            ))
          )}
          {footerAction && (
            <div className="combo-foot">
              <button
                type="button"
                className="btn btn-sm btn-light-primary"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setOpen(false);
                  setQuery('');
                  footerAction.onClick();
                }}
              >
                <Icon name="plus" />
                <span>{footerAction.label}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

