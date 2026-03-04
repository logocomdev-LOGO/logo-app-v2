import React, { useState, useMemo } from 'react';
import ConfiguratorModal from './components/UI/ConfiguratorModal.jsx';
import { ORACAL_8500 } from './constants/oracal.js';
import { RAL_COLORS } from './constants/ral.js';

// --- MOTEUR DE CALCUL DU PRIX (RÈGLES MÉTIER) ---
const calculateSignPrice = (metrics, options) => {
  if (!metrics || !metrics.perimeterCm) return 0;
  // Conversion en mètres
  const perimeterMeters = metrics.perimeterCm / 100;
  const widthMeters = (metrics.widthCm || 0) / 100;
  const heightMeters = (metrics.heightCm || 0) / 100; // Ajout de la hauteur pour les plaques

  // 1. CALCUL DES LETTRES (Base au mètre de périmètre)
  let baseMultiplier = 55; // Par défaut (70mm)

  // Selon la profondeur (40mm = 4cm, 70mm = 7cm, 100mm = 10cm)
  if (options.depth === 4) baseMultiplier = 50;
  else if (options.depth === 7) baseMultiplier = 55;
  else if (options.depth === 10) baseMultiplier = 60;

  // Suppléments Chants (RAL)
  const isChantBasic = ['blanc_std', 'noir_std', 'brut', '9016', '9005'].includes(options.chantColor);
  if (!isChantBasic) {
    baseMultiplier += 3; // +3 au multiplicateur pour peinture RAL
  }

  // Supplément Face (Vinyle)
  if (options.faceFinish === 'vinyl') {
    baseMultiplier += 3; // +3 au multiplicateur pour pose vinyle
  }

  const lettersPriceHT = perimeterMeters * baseMultiplier;

  // 2. CALCUL DES FIXATIONS & CAISSONS
  let fixationsPriceHT = 0;
  const isCaisson = options.fixationType === 'caisson' || options.fixationType === 'base';

  if (isCaisson) {
    // RÈGLES CAISSON EXACTES
    const caissonFixedFee = 149; // Frais unique
    const pricePerPlate = 180; // Prix de base par plaque
    const paintSupplement = 49; // Supplément peinture par plaque

    // Calcul du nombre de plaques nécessaires (Plaque max: 2.95m large x 1.40m haut)
    const platesHorizontal = Math.ceil(widthMeters / 2.95) || 1;
    const platesVertical = Math.ceil(heightMeters / 1.4) || 1;
    const numberOfPlates = platesHorizontal * platesVertical;
    // Vérification de la couleur de la structure
    const isFixationBasic = ['blanc_std', 'noir_std', '9016', '9005'].includes(options.fixationColor);
    // Prix d'une seule plaque (avec ou sans peinture)
    const plateCost = isFixationBasic ? pricePerPlate : pricePerPlate + paintSupplement;

    // Formule Finale Caisson
    fixationsPriceHT = caissonFixedFee + numberOfPlates * plateCost;
  } else {
    // RÈGLES FIXATIONS CLASSIQUES (ex: entretoises, rails)
    const numberOfSections = Math.ceil(widthMeters / 3.0) || 1;
    fixationsPriceHT = numberOfSections * 149;
  }
  // 3. PRIX TOTAL
  return lettersPriceHT + fixationsPriceHT;
};

export default function App() {
  const [text, setText] = useState('LOGO ENSEIGNE');
  const [isLed, setIsLed] = useState(true);
  const [depth, setDepth] = useState(7);
  const [textHeight, setTextHeight] = useState(30); // Hauteur en cm
  const [textDepth, setTextDepth] = useState(7); // Épaisseur en cm
  const [chantColor, setChantColor] = useState(RAL_COLORS.find((c) => c.id === '9005')); // Noir par défaut
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoType, setLogoType] = useState(null);
  const [cutThreshold, setCutThreshold] = useState(0.2);
  const [mode, setMode] = useState('text');
  const [metrics, setMetrics] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFont, setSelectedFont] = useState('montserrat');
  const [fixationType, setFixationType] = useState('vrac');
  const [sideFinish, setSideFinish] = useState('painted');
  const [activeWallId, setActiveWallId] = useState('off_white');
  const [faceFinish, setFaceFinish] = useState('standard');
  const [vinylColor, setVinylColor] = useState(ORACAL_8500[2]); // Yellow par défaut
  const [isRalModalOpen, setIsRalModalOpen] = useState(false);
  const [fixationDims, setFixationDims] = useState({});
  const [fixationColor, setFixationColor] = useState({ id: 'noir_std', hex: '#111827', name: 'Noir (Standard)' });
  const [isFixationRalModalOpen, setIsFixationRalModalOpen] = useState(false);
  const [bgType, setBgType] = useState('default1');
  const [uploadedBgTexture, setUploadedBgTexture] = useState(null);

  const setLogoFromFile = (file) => {
    const url = URL.createObjectURL(file);
    const type = file.type.includes('svg') ? 'svg' : 'image';
    setLogoUrl(url);
    setLogoType(type);
  };

  // Recalcul automatique dès qu'une option ou la taille change
  const currentPriceHT = useMemo(() => {
    return calculateSignPrice(metrics, {
      depth: textDepth, // en cm (ex: 4, 7 ou 10)
      chantColor: chantColor?.id,
      faceFinish,
      fixationType,
      fixationColor: fixationColor?.id,
    });
  }, [metrics, textDepth, chantColor, faceFinish, fixationType, fixationColor]);

  const currentPriceTTC = currentPriceHT * 1.2; // TVA 20%

  React.useEffect(() => {
    if (!metrics) return;
    const payload = {
      perimeter: metrics.perimeterCm ?? null,
      thickness: textDepth * 10,
      hasLed: isLed,
      type: mode === 'logo' ? 'logo' : 'text',
      fixationDims,
      fixationColor,
    };
    // TODO: Use fixationDims in price calculation engine
    // TODO: Intégrer fixationColor dans le calcul du devis (Peinture sur mesure).
    // eslint-disable-next-line no-console
    console.log(payload);
  }, [metrics, textDepth, isLed, mode, fixationDims, fixationColor]);

  return (
    <div className="app-root">
      <button
        type="button"
        className="config-launch"
        onClick={() => setIsModalOpen(true)}
      >
        Configurer mon enseigne
      </button>

      {isModalOpen && (
        <ConfiguratorModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          state={{
            text,
            isLed,
            depth,
            textHeight,
            textDepth,
            chantColor,
            logoUrl,
            logoType,
            cutThreshold,
            mode,
            metrics,
            selectedFont,
            fixationType,
            sideFinish,
            activeWallId,
            faceFinish,
            vinylColor,
            isRalModalOpen,
            fixationDims,
            fixationColor,
            isFixationRalModalOpen,
            bgType,
            uploadedBgTexture,
            currentPriceHT,
            currentPriceTTC,
          }}
          actions={{
            setText,
            setIsLed,
            setDepth,
            setTextHeight,
            setTextDepth,
            setChantColor,
            setLogoFromFile,
            setCutThreshold,
            setMode,
            setMetrics,
            setSelectedFont,
            setFixationType,
            setSideFinish,
            setActiveWallId,
            setFaceFinish,
            setVinylColor,
            setIsRalModalOpen,
            setFixationDims,
            setFixationColor,
            setIsFixationRalModalOpen,
            setBgType,
            setUploadedBgTexture,
          }}
        />
      )}
    </div>
  );
}

