'use client';

import { ReactNode } from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  icon?: ReactNode;
  description?: string;
}

export default function ToggleSwitch({
  checked,
  onChange,
  label,
  icon,
  description,
}: ToggleSwitchProps) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group">
      <div className="relative">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <div
          className={`w-11 h-6 rounded-full transition-colors duration-200 ease-in-out ${
            checked
              ? 'bg-green-600'
              : 'bg-gray-700 group-hover:bg-gray-600'
          }`}
        >
          <div
            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transform transition-transform duration-200 ease-in-out ${
              checked ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </div>
      </div>

      {(label || icon || description) && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            {icon && <span>{icon}</span>}
            {label && (
              <span className="text-sm text-gray-300 group-hover:text-white transition-colors">
                {label}
              </span>
            )}
          </div>
          {description && (
            <span className="text-xs text-gray-500">{description}</span>
          )}
        </div>
      )}
    </label>
  );
}
