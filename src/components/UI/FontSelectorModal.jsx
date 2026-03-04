import React from 'react';
import { fontOptions } from '../../constants/fonts';

export default function FontSelectorModal({
  isOpen,
  onClose,
  selectedFont,
  onSelectFont,
}) {
  if (!isOpen) return null;

  const currentFont = fontOptions.find((f) => f.value === selectedFont);

  const handleSelect = (fontValue) => {
    onSelectFont(fontValue);
    onClose();
  };

  const groupedFonts = fontOptions.reduce((acc, font) => {
    if (!acc[font.category]) acc[font.category] = [];
    acc[font.category].push(font);
    return acc;
  }, {});

  return (
    <div className="font-selector-modal">
      <div className="font-selector-modal__backdrop" onClick={onClose} />
      <div className="font-selector-modal__content">
        <header className="font-selector-modal__header">
          <h3>Choisir une police</h3>
          <button
            type="button"
            className="font-selector-modal__close"
            onClick={onClose}
          >
            ×
          </button>
        </header>

        <div className="font-selector-modal__body">
          {Object.entries(groupedFonts).map(([category, fonts]) => (
            <div key={category} className="font-section">
              <div className="font-section__title">{category}</div>
              <div className="font-grid">
                {fonts.map((font) => (
                  <button
                    type="button"
                    key={font.value}
                    className={
                      'font-card' +
                      (selectedFont === font.value ? ' is-active' : '')
                    }
                    onClick={() => handleSelect(font.value)}
                  >
                    <span className="font-card__name">{font.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
