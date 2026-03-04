import React from 'react';
import { RAL_COLORS } from '../../constants/ral.js';

export default function RalModal({
  isOpen,
  onClose,
  selectedColor,
  onSelectColor,
  title,
}) {
  if (!isOpen) return null;

  const handleSelect = (colorObj) => {
    onSelectColor(colorObj);
    onClose();
  };

  return (
    <div className="ral-modal">
      <div className="ral-modal__backdrop" onClick={onClose} />
      <div className="ral-modal__content">
        <header className="ral-modal__header">
          <h3>{title || 'NUANCIER RAL - COULEUR DES CHANTS'}</h3>
          <button
            type="button"
            className="ral-modal__close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="ral-modal__body">
          <div className="ral-grid">
            {RAL_COLORS.map((color) => (
              <button
                type="button"
                key={color.id}
                className={
                  'ral-card' +
                  (selectedColor?.id === color.id ? ' is-active' : '')
                }
                onClick={() => handleSelect(color)}
              >
                <div
                  className="ral-card__swatch"
                  style={{ backgroundColor: color.hex }}
                >
                  {selectedColor?.id === color.id && (
                    <span className="ral-card__check">✔</span>
                  )}
                </div>
                <div className="ral-card__label">
                  <span className="ral-card__name">{color.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
