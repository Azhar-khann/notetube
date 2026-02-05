'use client'

import { Check } from 'lucide-react';
import { GOAL_COLORS } from '../types';

interface ColorPickerProps {
  selectedColor: string;
  onColorChange: (color: string) => void;
  usedColors?: string[];
}

export default function ColorPicker({
  selectedColor,
  onColorChange,
  usedColors = [],
}: ColorPickerProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {GOAL_COLORS.map((color) => {
        const isSelected = selectedColor === color;
        const isUsed = usedColors.includes(color) && !isSelected;

        return (
          <button
            key={color}
            type="button"
            onClick={() => onColorChange(color)}
            disabled={isUsed}
            className={`
              w-8 h-8 rounded-full flex items-center justify-center transition-all
              ${isSelected ? 'ring-2 ring-offset-2 ring-gray-400' : ''}
              ${isUsed ? 'opacity-30 cursor-not-allowed' : 'hover:scale-110'}
            `}
            style={{ backgroundColor: color }}
            title={isUsed ? 'Already used by another goal' : undefined}
          >
            {isSelected && <Check className="w-4 h-4 text-white drop-shadow" />}
          </button>
        );
      })}
    </div>
  );
}
