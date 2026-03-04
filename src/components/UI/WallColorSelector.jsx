import React from 'react';
import { wallOptions } from '../../constants/wallOptions';

export default function WallColorSelector({ value, onChange }) {
  return (
    <div className="wall-color-selector">
      {wallOptions.map((option) => (
        <button
          key={option.id}
          type="button"
          className={`wall-color-selector__swatch${value === option.id ? ' is-active' : ''}`}
          style={{ backgroundColor: option.color }}
          onClick={() => onChange(option.id)}
          title={option.name}
        />
      ))}
    </div>
  );
}
