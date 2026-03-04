import React from 'react';
import { ORACAL_8500 } from '../../constants/oracal.js';

export default function OracalModal({
  isOpen,
  onClose,
  selectedColor,
  onSelectColor,
}) {
  if (!isOpen) return null;

  const handleSelect = (colorObj) => {
    onSelectColor(colorObj);
    onClose();
  };

  return (
    <div className="oracal-modal">
      <div className="oracal-modal__backdrop" onClick={onClose} />
      <div className="oracal-modal__content">
        <header className="oracal-modal__header">
          <h3>NUANCIER DE COULEURS</h3>
          <button
            type="button"
            className="oracal-modal__close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="oracal-modal__body">
          <div className="oracal-grid">
            {ORACAL_8500.map((color) => (
              <button
                type="button"
                key={color.id}
                className={
                  'oracal-card' +
                  (selectedColor?.id === color.id ? ' is-active' : '')
                }
                onClick={() => handleSelect(color)}
              >
                <div
                  className="oracal-card__swatch"
                  style={{ backgroundColor: color.hex }}
                >
                  {selectedColor?.id === color.id && (
                    <span className="oracal-card__check">✔</span>
                  )}
                </div>
                <div className="oracal-card__label">
                  <span className="oracal-card__name">{color.name}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
