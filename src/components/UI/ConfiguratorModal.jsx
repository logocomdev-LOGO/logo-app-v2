import React from 'react';
import Scene from '../Scene.jsx';
import { fontOptions } from '../../constants/fonts';
import { FIXATION_OPTIONS } from '../../constants/fixations';
import FontSelectorModal from './FontSelectorModal';
import OracalModal from './OracalModal';
import RalModal from './RalModal';

export default function ConfiguratorModal({
  isOpen,
  onClose,
  state,
  actions,
}) {
  if (!isOpen) return null;

  const {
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
  } = state;

  const {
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
  } = actions;

  const [inputValue, setInputValue] = React.useState(text);
  const [isFontModalOpen, setIsFontModalOpen] = React.useState(false);
  const [isOracalModalOpen, setIsOracalModalOpen] = React.useState(false);
  const [tempWidth, setTempWidth] = React.useState('');
  const [tempClearance, setTempClearance] = React.useState('');
  const [tempDepth, setTempDepth] = React.useState('');
  const [customWidth, setCustomWidth] = React.useState(''); // NOUVEAU : Longueur forcée
  const [facadeWidthCm, setFacadeWidthCm] = React.useState('');
  const [facadeHeightCm, setFacadeHeightCm] = React.useState(300); // 3m par défaut
  const [customBgColor, setCustomBgColor] = React.useState('#6366F1'); // Couleur custom du mur
  const uploadedUrlRef = React.useRef(null);
  const [isAdvancedMode, setIsAdvancedMode] = React.useState(false);
  const [wizardStep, setWizardStep] = React.useState(1);

  React.useEffect(() => {
    return () => {
      if (uploadedUrlRef.current) URL.revokeObjectURL(uploadedUrlRef.current);
    };
  }, []);

  React.useEffect(() => {
    setInputValue(text);
  }, [text]);

  React.useEffect(() => {
    const id = setTimeout(() => {
      if (inputValue !== text) setText(inputValue);
    }, 300);
    return () => clearTimeout(id);
  }, [inputValue, text, setText]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setMode('logo');
    setLogoFromFile(file);
  };

  const currentFontName =
    fontOptions.find((f) => f.value === selectedFont)?.name || 'Montserrat';

  // --- MOTEUR DE CALCUL DU PRIX (RÈGLES MÉTIER OFFICIELLES) ---
  const { priceHT, priceTTC, exactPerimeterMeters } = React.useMemo(() => {
    if (!metrics || !metrics.perimeterCm) return { priceHT: 0, priceTTC: 0, exactPerimeterMeters: 0 };
    // Conversion en mètres
    const perimeterMeters = metrics.perimeterCm / 100;
    const widthMeters = (metrics.widthCm || 0) / 100;
    const heightMeters = (textHeight || 0) / 100; // On utilise la hauteur de l'enseigne
    // 1. CALCUL DES LETTRES (Base au mètre de périmètre)
    let baseMultiplier = 55; // Par défaut (70mm)
    // Selon la profondeur
    if (textDepth === 4) baseMultiplier = 50;
    else if (textDepth === 7) baseMultiplier = 55;
    else if (textDepth === 10) baseMultiplier = 60;

    // Suppléments Chants (RAL)
    const isChantBasic = ['blanc_std', 'noir_std', 'brut', '9016', '9005'].includes(chantColor?.id);
    if (!isChantBasic) baseMultiplier += 3;
    // Supplément Face (Vinyle)
    if (faceFinish === 'vinyl') baseMultiplier += 3;
    let totalHT = perimeterMeters * baseMultiplier;
    // 2. CALCUL DES FIXATIONS & CAISSONS
    let fixationsPriceHT = 0;
    if (fixationType === 'caisson') {
      // RÈGLES CAISSON EXACTES
      const caissonFixedFee = 149; // Frais unique
      const pricePerPlate = 180; // Prix de base par plaque
      const paintSupplement = 49; // Supplément peinture par plaque

      // On utilise les dimensions forcées par l'utilisateur s'il y en a, sinon les dimensions de l'enseigne
      const finalWidthM = (fixationDims?.width != null ? fixationDims.width : metrics.widthCm || 0) / 100;
      const finalHeightM = (fixationDims?.clearance != null ? fixationDims.clearance : textHeight || 0) / 100;
      // Calcul du nombre de plaques nécessaires (Plaque max: 2.95m large x 1.40m haut)
      const platesHorizontal = Math.ceil(finalWidthM / 2.95) || 1;
      const platesVertical = Math.ceil(finalHeightM / 1.40) || 1;
      const numberOfPlates = platesHorizontal * platesVertical;
      // Vérification de la couleur de la structure
      const isFixationBasic = ['blanc_std', 'noir_std', '9016', '9005'].includes(fixationColor?.id);

      // Prix d'une seule plaque (avec ou sans peinture)
      const plateCost = isFixationBasic ? pricePerPlate : (pricePerPlate + paintSupplement);

      // Formule Finale Caisson
      fixationsPriceHT = caissonFixedFee + (numberOfPlates * plateCost);
    } else if (fixationType !== 'vrac' && fixationType !== null) {
      // RÈGLES FIXATIONS CLASSIQUES HORS CAISSON (ex: plafond, cotes, mur)
      const finalWidthM = (fixationDims?.width != null ? fixationDims.width : metrics.widthCm || 0) / 100;

      // 149€ par tronçon de 3 mètres entamé
      const numberOfSections = Math.ceil(finalWidthM / 3.0) || 1;
      fixationsPriceHT = numberOfSections * 149;
    }
    totalHT += fixationsPriceHT;
    // 3. Plancher minimum
    if (totalHT < 50) totalHT = 50;
    return {
      priceHT: totalHT,
      priceTTC: totalHT * 1.20,
      exactPerimeterMeters: perimeterMeters,
    };
  }, [metrics, textDepth, chantColor, faceFinish, fixationType, fixationDims, textHeight, fixationColor]);

  // --- DÉTECTION DES MODALES OUVERTES (Pour masquer les cotes 3D) ---
  const isAnyModalOpen = isFontModalOpen || isOracalModalOpen || isRalModalOpen || isFixationRalModalOpen;

  return (
    <div className="config-modal">
      <div className="config-modal__backdrop" onClick={onClose} />
      <div className="config-modal__content">
        <div className="config-modal__left relative overflow-hidden w-full h-full">
          <div className="relative w-full h-full overflow-hidden">
            {/* === MODULE GAUCHE : SÉLECTEUR DE MUR (Pilule Sécurisée) === */}
            <div style={{ position: 'absolute', top: '24px', left: '24px', zIndex: 999, display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '12px', backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(8px)', padding: '8px 16px', borderRadius: '50px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', border: '1px solid rgba(255,255,255,0.5)' }}>
              {/* 1. Mur Blanc-Gris (Défaut) */}
              <button
                type="button"
                onClick={() => { setBgType('default1'); setUploadedBgTexture(null); }}
                style={{ width: '34px', height: '34px', borderRadius: '50%', padding: '2px', cursor: 'pointer', backgroundColor: 'transparent', transition: 'all 0.2s', border: bgType === 'default1' ? '2px solid #D83A82' : '2px solid transparent' }}
                title="Mur Blanc-Gris"
              >
                <div style={{ width: '100%', height: '100%', borderRadius: '50%', backgroundColor: '#E2E4E9', border: '1px solid #D1D5DB' }} />
              </button>
          {/* 2. Palette de Couleur (Custom) */}
          <div
            style={{ position: 'relative', width: '34px', height: '34px', borderRadius: '50%', padding: '2px', cursor: 'pointer', transition: 'all 0.2s', border: bgType === 'color' ? '2px solid #D83A82' : '2px solid transparent' }}
            title="Couleur sur-mesure"
          >
            <input
              type="color"
              value={customBgColor}
              onChange={(e) => {
                setCustomBgColor(e.target.value);
                setBgType('color');
                setUploadedBgTexture(null);
              }}
              style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
            />
            <div style={{ width: '100%', height: '100%', borderRadius: '50%', backgroundColor: customBgColor, border: '1px solid rgba(0,0,0,0.1)', pointerEvents: 'none' }} />
          </div>
          {/* Ligne de séparation */}
          <div style={{ width: '1px', height: '20px', backgroundColor: '#E5E7EB' }} />
          {/* 3. Upload Image */}
          <label
            style={{ width: '34px', height: '34px', borderRadius: '50%', border: bgType === 'upload' ? '2px dashed #D83A82' : '2px dashed #9CA3AF', backgroundColor: bgType === 'upload' ? 'rgba(216, 58, 130, 0.1)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', margin: 0 }}
            title="Importer une image de façade"
          >
            <input
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setUploadedBgTexture(URL.createObjectURL(e.target.files[0]));
                  setBgType('upload');
                }
              }}
            />
            <svg style={{ width: '16px', height: '16px', stroke: bgType === 'upload' ? '#D83A82' : '#4B5563' }} fill="none" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
          </label>
        </div>

            {/* === MODULE DROIT : SUPER TOGGLE DAY/NIGHT (Sécurisé) === */}
            <div style={{ position: 'absolute', top: '24px', right: '24px', zIndex: 100 }}>
              <button
                type="button"
                onClick={() => setIsLed(!isLed)}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  width: '140px',
                  height: '44px',
                  padding: '4px',
                  borderRadius: '50px',
                  cursor: 'pointer',
                  border: isLed ? '3px solid #333333' : '3px solid #F59E0B',
                  backgroundColor: isLed ? '#111111' : '#FBBF24',
                  transition: 'all 0.5s ease',
                  outline: 'none',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
                }}
                aria-label={isLed ? 'Mode nuit' : 'Mode jour'}
              >
                {/* Textes (Day / Night) */}
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '0 20px',
                    pointerEvents: 'none',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    letterSpacing: '1px',
                  }}
                >
                  <span style={{ color: 'white', opacity: isLed ? 0 : 1, transition: 'opacity 0.3s' }}>DAY</span>
                  <span style={{ color: 'white', opacity: isLed ? 1 : 0, transition: 'opacity 0.3s' }}>NIGHT</span>
                </div>
                {/* Cercle coulissant (Poignée) */}
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    backgroundColor: 'white',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.2)',
                    transform: isLed ? 'translateX(0px)' : 'translateX(90px)',
                    transition: 'transform 0.5s cubic-bezier(0.4, 0.0, 0.2, 1)',
                    zIndex: 10,
                  }}
                >
                  {/* Icône dynamique */}
                  {!isLed ? (
                    // Soleil (Orange)
                    <svg style={{ width: '18px', height: '18px', color: '#F59E0B' }} viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-1.5 3.358c-.91 1.024-1.674 2.242-2.25 3.434a.75.75 0 00.636 1.092h1.228a.75.75 0 00.636-1.092c-.576-1.192-1.34-2.41-2.25-3.434a4.5 4.5 0 01-1.5-3.358zM3.75 12a8.25 8.25 0 0016.5 0v-.565a.75.75 0 00-1.5 0v.565a6.75 6.75 0 01-13.5 0v-.565a.75.75 0 00-1.5 0v.565zM12 18.75a.75.75 0 01.75.75v.75a2.25 2.25 0 01-4.5 0v-.75a.75.75 0 01.75-.75h3z" />
                    </svg>
                  ) : (
                    // Lune (Noire)
                    <svg style={{ width: '18px', height: '18px', color: '#000000' }} viewBox="0 0 24 24" fill="currentColor">
                      <path
                        fillRule="evenodd"
                        d="M9.528 1.718a.75.75 0 01.162.819A8.97 8.97 0 009 6a9 9 0 009 9 8.97 8.97 0 003.463-.69.75.75 0 01.981.98 10.503 10.503 0 01-9.694 6.46c-5.799 0-10.5-4.701-10.5-10.5 0-4.368 2.667-8.112 6.46-9.694a.75.75 0 01.818.162z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </div>
              </button>
            </div>

            <Scene
              text={text}
              depth={depth}
              isLed={isLed}
              chantColor={chantColor}
              logoUrl={mode === 'logo' ? logoUrl : null}
              logoType={logoType}
              threshold={cutThreshold}
              mode={mode}
              onMetricsChange={setMetrics}
              font={selectedFont}
              fixationType={fixationType}
              sideFinish={sideFinish}
              activeWallId={activeWallId}
              faceFinish={faceFinish}
              vinylColor={vinylColor}
              fixationDims={fixationDims}
              fixationColor={fixationColor}
              textHeight={textHeight}
              textDepth={textDepth}
              bgType={bgType}
              uploadedBgTexture={uploadedBgTexture}
              customBgColor={customBgColor}
              customWidth={customWidth} /* NOUVELLE PROP TRANSMISE */
              facadeWidthCm={facadeWidthCm}
              facadeHeightCm={facadeHeightCm}
              hideMeasurements={isAnyModalOpen} /* <-- NOUVELLE PROP ICI */
            />

          </div>
        </div>

        {/* ========================================== */}
        {/* CHEF D'ORCHESTRE : WIZARD vs MODE AVANCÉ   */}
        {/* ========================================== */}
        {!isAdvancedMode ? (
          <aside className="bg-white flex flex-col h-full max-h-[calc(100vh-4rem)] relative z-10 shadow-[-10px_0_30px_rgba(0,0,0,0.03)] border-l border-gray-100 w-full overflow-hidden">
            {/* WIZARD HEADER */}
            <header className="px-8 py-6 flex items-center justify-between z-20">
              <div className="flex items-center gap-3">
                <button onClick={() => setWizardStep(Math.max(1, wizardStep - 1))} className={`w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors cursor-pointer ${wizardStep === 1 ? 'opacity-0 pointer-events-none' : ''}`}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <span className="text-[11px] font-bold text-gray-400 tracking-widest uppercase">Étape {wizardStep}/4</span>
              </div>
              <button onClick={() => setIsAdvancedMode(true)} className="flex items-center gap-1.5 text-[11px] font-bold text-[#D83A82] bg-[#D83A82]/10 px-3 py-1.5 rounded-full hover:bg-[#D83A82]/20 transition-colors cursor-pointer">
                Mode Avancé
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
              </button>
            </header>
        {/* WIZARD BODY */}
        <div className="flex-1 flex flex-col items-center justify-center px-12 pb-20 overflow-y-auto">
          {/* ÉTAPE 1 : TYPE DE PROJET */}
          {wizardStep === 1 && (
            <div className="w-full max-w-sm flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-black text-gray-900 text-center tracking-tight">Que souhaitez-vous créer ?</h2>
              <div className="grid grid-cols-1 gap-4">
                <button onClick={() => { setMode('text'); setWizardStep(2); }} className="p-6 bg-white border-2 border-gray-100 hover:border-[#D83A82] rounded-2xl shadow-sm hover:shadow-md transition-all group flex flex-col items-center gap-3 cursor-pointer">
                  <svg className="w-12 h-12 text-gray-700 group-hover:text-[#D83A82] group-hover:scale-110 transition-all duration-300 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7V4h16v3M12 4v16m0 0H8m4 0h4" />
                      </svg>
                  <span className="font-bold text-gray-800">Un texte en 3D</span>
                </button>
                <button onClick={() => { setMode('logo'); setWizardStep(2); }} className="p-6 bg-white border-2 border-gray-100 hover:border-[#D83A82] rounded-2xl shadow-sm hover:shadow-md transition-all group flex flex-col items-center gap-3 cursor-pointer">
                  <svg className="w-12 h-12 text-gray-700 group-hover:text-[#D83A82] group-hover:scale-110 transition-all duration-300 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                  <span className="font-bold text-gray-800">Mon propre logo</span>
                </button>
              </div>
            </div>
          )}
          {/* ÉTAPE 2 : CONTENU */}
          {wizardStep === 2 && (
            <div className="w-full max-w-sm flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-black text-gray-900 text-center tracking-tight">{mode === 'text' ? 'Quel est votre texte ?' : 'Importez votre fichier'}</h2>
              {mode === 'text' ? (
                <div className="flex flex-col gap-4">
                  <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Ex: MA BOUTIQUE" className="w-full px-5 py-4 bg-gray-50 border-2 border-gray-200 text-gray-900 rounded-2xl text-lg font-bold focus:outline-none focus:border-[#D83A82] focus:bg-white transition-all text-center shadow-inner" style={{ colorScheme: 'light' }} />
                  <button onClick={() => setWizardStep(3)} disabled={!inputValue} className="w-full bg-[#111827] disabled:bg-gray-300 hover:bg-black text-white font-bold py-4 rounded-xl transition-all active:scale-[0.98] cursor-pointer">Continuer</button>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <label className="group flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 hover:border-[#D83A82] rounded-2xl bg-gray-50 hover:bg-[#D83A82]/5 transition-all cursor-pointer">
                    <input type="file" accept="image/*,.svg" className="hidden" onChange={(e) => { handleFileChange(e); setTimeout(() => setWizardStep(3), 500); }} />
                    <div className="w-12 h-12 mb-3 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 group-hover:text-[#D83A82] transition-colors"><svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg></div>
                    <span className="text-sm font-semibold text-gray-600 group-hover:text-[#D83A82] text-center px-4">{logoUrl ? 'Fichier chargé. Cliquer pour modifier.' : 'Déposer un logo (JPG, PNG, SVG)'}</span>
                  </label>
                  {logoUrl && <button onClick={() => setWizardStep(3)} className="w-full bg-[#111827] hover:bg-black text-white font-bold py-4 rounded-xl transition-all active:scale-[0.98] cursor-pointer">Continuer</button>}
                </div>
              )}
            </div>
          )}
          {/* ÉTAPE 3 : DIMENSIONS */}
          {wizardStep === 3 && (
            <div className="w-full max-w-sm flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-black text-gray-900 text-center tracking-tight">Quelle hauteur (en cm) ?</h2>
              <p className="text-sm text-gray-500 text-center -mt-4">La longueur se calcule automatiquement.</p>
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-center gap-4">
                  <input type="number" min="10" max="200" value={textHeight} onChange={(e) => setTextHeight(Number(e.target.value))} className="w-32 px-2 py-4 bg-gray-50 border-2 border-gray-200 text-gray-900 rounded-2xl text-3xl font-black text-center focus:outline-none focus:border-[#D83A82] focus:bg-white transition-all shadow-inner" style={{ colorScheme: 'light' }} />
                  <span className="text-2xl font-bold text-gray-400">cm</span>
                </div>
                <button onClick={() => setWizardStep(4)} className="w-full mt-4 bg-[#111827] hover:bg-black text-white font-bold py-4 rounded-xl transition-all active:scale-[0.98] cursor-pointer">Continuer</button>
              </div>
            </div>
          )}
          {/* ÉTAPE 4 : FINITION */}
          {wizardStep === 4 && (
            <div className="w-full max-w-sm flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-2xl font-black text-gray-900 text-center tracking-tight">{mode === 'text' ? 'La touche finale' : 'C\'est parfait !'}</h2>
              {mode === 'text' && (
                <div className="flex flex-col gap-3">
                  <label className="text-[12px] font-bold text-gray-400 uppercase tracking-widest text-center">Choisissez votre typographie</label>
                  <button type="button" onClick={() => setIsFontModalOpen(true)} className="flex items-center justify-between w-full px-6 py-5 bg-white border-2 border-gray-200 hover:border-[#D83A82] rounded-2xl transition-all shadow-sm group cursor-pointer">
                    <span className="text-[16px] font-medium text-gray-800">Police: <span className="font-bold">{currentFontName}</span></span>
                    <svg className="w-5 h-5 text-gray-400 group-hover:text-[#D83A82] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
                  </button>
                </div>
              )}
              <button onClick={() => setIsAdvancedMode(true)} className="w-full mt-4 bg-[#D83A82] hover:bg-[#b02d68] text-white font-bold py-4 rounded-xl shadow-lg shadow-[#D83A82]/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer">
                Voir mon devis final
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
            </div>
          )}
        </div>
      </aside>
        ) : (
        <aside className="bg-white flex flex-col h-full max-h-[calc(100vh-4rem)] relative z-10 shadow-[-10px_0_30px_rgba(0,0,0,0.03)] border-l border-gray-100 w-full overflow-hidden">
          {/* HEADER APPLE STYLE */}
          <header className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white/80 backdrop-blur-md sticky top-0 z-20">
            <h2 className="m-0 font-bold text-gray-900 text-[18px] tracking-tight">
              Configuration
            </h2>
            <button
              type="button"
              className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-900 transition-colors cursor-pointer"
              onClick={onClose}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </header>
      {/* CONTROLS CONTAINER */}
      <div className="flex-1 overflow-y-auto px-8 pt-8 pb-32 flex flex-col gap-8 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
        
        {/* 1. SÉLECTION DU MODE */}
        <div className="flex flex-col gap-2.5">
          <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Type de projet</label>
          <div className="flex p-1 bg-gray-100/80 rounded-[14px] shadow-inner">
            <button type="button" className={`flex-1 py-2.5 text-[14px] font-semibold rounded-[10px] transition-all duration-300 cursor-pointer ${mode === 'text' ? 'bg-white text-gray-900 shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'}`} onClick={() => setMode('text')}>Texte 3D</button>
            <button type="button" className={`flex-1 py-2.5 text-[14px] font-semibold rounded-[10px] transition-all duration-300 cursor-pointer ${mode === 'logo' ? 'bg-white text-gray-900 shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'}`} onClick={() => setMode('logo')}>Logo sur-mesure</button>
          </div>
        </div>
        {/* 2. ENTRÉE TEXTE OU UPLOAD */}
        {mode === 'logo' ? (
          <div className="flex flex-col gap-2.5">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Votre Fichier</label>
            <label className="group flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-200 hover:border-[#D83A82] rounded-2xl bg-gray-50 hover:bg-[#D83A82]/5 transition-all cursor-pointer">
              <input type="file" accept="image/*,.svg" className="hidden" onChange={handleFileChange} />
              <div className="w-10 h-10 mb-2 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-400 group-hover:text-[#D83A82] transition-colors"><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg></div>
              <span className="text-sm font-semibold text-gray-600 group-hover:text-[#D83A82]">{logoUrl ? 'Remplacer le logo' : 'Importer un logo'}</span>
            </label>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Saisie du texte</label>
            <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Ex: MA BOUTIQUE" className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 text-gray-900 rounded-2xl text-[15px] font-medium focus:outline-none focus:ring-2 focus:ring-[#D83A82]/20 focus:border-[#D83A82] focus:bg-white transition-all shadow-sm" style={{ colorScheme: 'light' }} />
          </div>
        )}
        {/* RÉGLAGES FAÇADE */}
        {bgType === 'upload' && uploadedBgTexture && (
          <div className="p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100/80 rounded-2xl shadow-sm">
            <h3 className="text-[13px] font-bold text-blue-900 mb-4 flex items-center gap-2"><svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg> ÉCHELLE DE LA FAÇADE</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5"><label className="text-[12px] font-semibold text-blue-800">Hauteur (cm)</label><input type="number" value={facadeHeightCm} onChange={(e) => setFacadeHeightCm(Number(e.target.value))} className="w-full px-3 py-2.5 bg-white border border-blue-200 text-blue-900 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm" style={{ colorScheme: 'light' }} /></div>
              <div className="flex flex-col gap-1.5"><label className="text-[12px] font-semibold text-blue-800">Largeur (cm)</label><input type="number" value={facadeWidthCm} onChange={(e) => setFacadeWidthCm(e.target.value)} placeholder="Auto" className="w-full px-3 py-2.5 bg-white border border-blue-200 text-blue-900 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm placeholder-blue-300" style={{ colorScheme: 'light' }} /></div>
            </div>
          </div>
        )}
        {/* DIMENSIONS */}
        <div className="flex flex-col gap-2.5">
          <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Dimensions de l&apos;enseigne</label>
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5"><span className="text-[12px] font-semibold text-gray-600 text-center">Hauteur (cm)</span><input type="number" min="10" max="200" value={textHeight} onChange={(e) => setTextHeight(Number(e.target.value))} className="w-full px-3 py-3 bg-gray-50 border border-gray-200 text-gray-900 rounded-xl text-center text-sm font-bold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#D83A82]/20 focus:border-[#D83A82] transition-all shadow-sm" style={{ colorScheme: 'light' }} /></div>
            <div className="flex flex-col gap-1.5"><span className="text-[12px] font-semibold text-gray-600 text-center" title="Laissez vide pour auto">Longueur (cm)</span><input type="number" min="10" placeholder="Auto" value={customWidth} onChange={(e) => setCustomWidth(e.target.value)} className="w-full px-3 py-3 bg-gray-50 border border-gray-200 text-gray-900 rounded-xl text-center text-sm font-bold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#D83A82]/20 focus:border-[#D83A82] transition-all shadow-sm placeholder-gray-400" style={{ colorScheme: 'light' }} /></div>
            <div className="flex flex-col gap-1.5"><span className="text-[12px] font-semibold text-gray-600 text-center">Épaisseur (mm)</span><select value={textDepth} onChange={(e) => setTextDepth(Number(e.target.value))} className="w-full px-2 py-3 bg-gray-50 border border-gray-200 text-gray-900 rounded-xl text-center text-sm font-bold focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#D83A82]/20 focus:border-[#D83A82] transition-all shadow-sm appearance-none cursor-pointer" style={{ colorScheme: 'light' }}><option value={4}>40 mm</option><option value={7}>70 mm</option><option value={10}>100 mm</option></select></div>
          </div>
        </div>
        {/* ÉCLAIRAGE / FACE */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between ml-1"><label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Type de face</label><span className="text-[10px] font-bold text-[#D83A82] bg-[#D83A82]/10 px-2 py-0.5 rounded-full">+ Info</span></div>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setFaceFinish('standard')} className={`flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all duration-300 cursor-pointer ${faceFinish === 'standard' ? 'border-[#D83A82] bg-[#D83A82]/5 shadow-[0_4px_15px_rgba(216,58,130,0.1)]' : 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'}`}><div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold transition-colors ${faceFinish === 'standard' ? 'bg-[#D83A82] text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}>A</div><span className={`text-[13px] font-semibold ${faceFinish === 'standard' ? 'text-gray-900' : 'text-gray-500'}`}>Éclairage blanc</span></button>
            <button type="button" onClick={() => setFaceFinish('vinyl')} className={`flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border-2 transition-all duration-300 cursor-pointer ${faceFinish === 'vinyl' ? 'border-[#D83A82] bg-[#D83A82]/5 shadow-[0_4px_15px_rgba(216,58,130,0.1)]' : 'border-gray-100 bg-white hover:border-gray-200 hover:bg-gray-50'}`}><div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold transition-colors ${faceFinish === 'vinyl' ? 'bg-[#D83A82] text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}>A</div><span className={`text-[13px] font-semibold ${faceFinish === 'vinyl' ? 'text-gray-900' : 'text-gray-500'}`}>Face vinylée</span></button>
          </div>
          {faceFinish === 'vinyl' && (<button type="button" onClick={() => setIsOracalModalOpen(true)} className="mt-2 w-full flex items-center justify-between p-4 bg-gray-900 hover:bg-black text-white rounded-xl transition-all shadow-md group cursor-pointer"><div className="flex items-center gap-3"><div className="w-5 h-5 rounded-full border border-white/20" style={{ backgroundColor: vinylColor?.hex || '#ff00ff' }} /><span className="text-[14px] font-semibold tracking-wide">Nuancier ORACAL (Vinyle)</span></div><svg className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>)}
        </div>
        {/* POLICE & COULEUR CHANTS */}
        <div className="flex flex-col gap-4 border-t border-gray-100 pt-6">
          {mode === 'text' && (
            <div className="flex flex-col gap-2.5">
              <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Typographie</label>
              <button type="button" onClick={() => setIsFontModalOpen(true)} className="flex items-center justify-between w-full px-5 py-4 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-2xl transition-all shadow-sm group cursor-pointer"><span className="text-[15px] font-medium text-gray-800 truncate pr-4">Police: <span className="font-bold">{currentFontName}</span></span><svg className="w-5 h-5 text-gray-400 group-hover:text-[#D83A82] transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest ml-1">Couleur des chants (Côtés)</label>

            {/* Toggle Brut / Peint */}
            <div className="flex p-1 bg-gray-100/80 rounded-[14px] shadow-inner mb-1">
              <button
                type="button"
                className={`flex-1 py-2 text-[13px] font-semibold rounded-[10px] transition-all duration-300 cursor-pointer ${chantColor?.id === 'brut' ? 'bg-white text-gray-900 shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'}`}
                onClick={() => setChantColor({ id: 'brut', hex: '#F8F9FA', name: 'Blanc (Brut)' })}
              >
                Blanc d'origine
              </button>
              <button
                type="button"
                className={`flex-1 py-2 text-[13px] font-semibold rounded-[10px] transition-all duration-300 cursor-pointer ${chantColor?.id !== 'brut' ? 'bg-white text-gray-900 shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'}`}
                onClick={() => {
                  if (chantColor?.id === 'brut') setChantColor({ id: '9005', hex: '#0A0A0A', name: 'RAL 9005' });
                }}
              >
                Peint (RAL)
              </button>
            </div>
        {/* Bouton de sélection RAL (Visible uniquement si "Peint" est actif) */}
        {chantColor?.id !== 'brut' && (
          <button type="button" onClick={() => setIsRalModalOpen(true)} className="flex items-center justify-between w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl transition-all shadow-sm group cursor-pointer animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-3">
              <div className="w-5 h-5 rounded-full border border-gray-300 shadow-sm" style={{ backgroundColor: chantColor?.hex || '#0A0A0A' }} />
              <span className="text-[14px] font-bold text-gray-800">{chantColor?.name || 'RAL 9005'}</span>
            </div>
            <span className="text-[11px] font-bold text-[#D83A82] bg-white px-2.5 py-1 rounded-md border border-gray-200 shadow-sm group-hover:border-[#D83A82]/30 transition-colors">Modifier</span>
          </button>
        )}
      </div>
        </div>
        {/* FIXATIONS */}
        <div className="flex flex-col gap-2.5 border-t border-gray-100 pt-6">
          <div className="flex items-center justify-between ml-1 mb-1"><label className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Fixations des lettres</label><span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">+ Info</span></div>
          <div className="grid grid-cols-3 gap-2">
            {FIXATION_OPTIONS.map((option) => (
              <button key={option.id} type="button" className={`flex flex-col items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all duration-200 cursor-pointer ${fixationType === option.id ? 'border-[#D83A82] bg-[#D83A82]/5' : 'border-gray-100 bg-white hover:border-gray-200'}`} onClick={() => setFixationType(option.id)} title={option.label}>
                <div className={`text-2xl ${fixationType === option.id ? 'text-[#D83A82]' : 'text-gray-600'}`}>{option.icon}</div>
                <span className={`text-[11px] leading-tight text-center ${fixationType === option.id ? 'font-bold text-[#D83A82]' : 'font-medium text-gray-500'}`}>{option.label}</span>
              </button>
            ))}
          </div>
        </div>
        {/* DÉTAILS FIXATIONS */}
        {fixationType !== 'vrac' && (
          <div className="p-5 bg-white border-2 border-[#D83A82]/20 rounded-2xl shadow-sm relative overflow-hidden flex flex-col gap-4 mt-2 shrink-0">
            {/* Fond d'accentuation subtil */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#D83A82] opacity-[0.03] rounded-full translate-x-10 -translate-y-10 pointer-events-none" />
            
            {/* Titre Dynamique (Résumé des réglages) */}
            <div className="font-bold text-gray-700 text-[13px] m-0 relative z-10 flex items-center justify-center gap-2 text-center flex-wrap">
              <svg className="w-4 h-4 text-[#D83A82] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="text-[#D83A82]">{fixationColor?.name || 'RAL 9005'}</span>
              <span className="text-gray-300">•</span>
              <span className="bg-gray-100 px-2 py-0.5 rounded-md text-gray-600 tracking-wide whitespace-nowrap">
                L: {fixationDims?.width ? `${fixationDims.width}cm` : 'Auto'} × {fixationType === 'caisson' ? 'H:' : 'G:'} {fixationDims?.clearance ? `${fixationDims.clearance}cm` : 'Auto'}
              </span>
            </div>
            
            {/* Sélection de la couleur des fixations */}
            <div className="relative z-10 flex flex-col gap-2 mt-2">
              <div className="flex p-1 bg-gray-100/80 rounded-[12px] shadow-inner">
                <button
                  type="button"
                  onClick={() => setFixationColor({ id: 'noir_std', hex: '#111827', name: 'Noir (Standard)' })}
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all cursor-pointer ${(fixationColor?.id === 'noir_std' || fixationColor?.id === '9005') ? 'bg-white text-gray-900 shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Noir
                </button>
                <button
                  type="button"
                  onClick={() => setFixationColor({ id: 'blanc_std', hex: '#F9FAFB', name: 'Blanc (Standard)' })}
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all cursor-pointer ${fixationColor?.id === 'blanc_std' ? 'bg-white text-gray-900 shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Blanc
                </button>
                <button
                  type="button"
                  onClick={() => setIsFixationRalModalOpen(true)}
                  className={`flex-1 py-1.5 text-[12px] font-semibold rounded-[10px] transition-all cursor-pointer ${(fixationColor?.id !== 'noir_std' && fixationColor?.id !== 'blanc_std' && fixationColor?.id !== '9005') ? 'bg-white text-[#D83A82] shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  RAL...
                </button>
              </div>

              {/* Bouton pour modifier le RAL si "Autre RAL" est actif */}
              {(fixationColor?.id !== 'noir_std' && fixationColor?.id !== 'blanc_std' && fixationColor?.id !== '9005') && (
                <button type="button" onClick={() => setIsFixationRalModalOpen(true)} className="flex items-center justify-between w-full p-2.5 bg-white border border-gray-200 rounded-xl transition-all group cursor-pointer animate-in fade-in slide-in-from-top-1">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border border-gray-300 shadow-sm" style={{ backgroundColor: fixationColor?.hex || '#0A0A0A' }} />
                    <span className="text-[12px] font-bold text-gray-700">{fixationColor?.name}</span>
                  </div>
                  <span className="text-[10px] font-bold text-[#D83A82] bg-gray-50 border border-gray-200 px-2 py-0.5 rounded-md shadow-sm transition-colors">Modifier</span>
                </button>
              )}
            </div>
            
            {/* Champs de saisie des dimensions */}
            <div className="grid grid-cols-2 gap-3 relative z-10">
              {(fixationType === 'plafond' || fixationType === 'cotes' || fixationType === 'mur' || fixationType === 'caisson') && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-gray-500 text-center uppercase tracking-wider">Largeur (cm)</label>
                  <input type="number" value={tempWidth} onChange={(e) => setTempWidth(e.target.value)} placeholder="Auto" className="w-full px-3 py-2.5 bg-gray-50 text-gray-900 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D83A82]/20 focus:border-[#D83A82] text-sm font-semibold transition-all placeholder-gray-400 text-center" style={{ colorScheme: 'light' }} />
                </div>
              )}
              {(fixationType === 'plafond' || fixationType === 'caisson') && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-gray-500 text-center uppercase tracking-wider">{fixationType === 'caisson' ? 'Hauteur (cm)' : 'Garde au sol'}</label>
                  <input type="number" value={tempClearance} onChange={(e) => setTempClearance(e.target.value)} placeholder="Auto" className="w-full px-3 py-2.5 bg-gray-50 text-gray-900 border border-gray-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D83A82]/20 focus:border-[#D83A82] text-sm font-semibold transition-all placeholder-gray-400 text-center" style={{ colorScheme: 'light' }} />
                </div>
              )}
            </div>
            
            {/* Bouton Appliquer */}
            <button onClick={() => setFixationDims({ width: tempWidth ? parseFloat(tempWidth) : null, clearance: tempClearance ? parseFloat(tempClearance) : null })} className="relative z-10 w-full mt-1 bg-[#111827] hover:bg-[#D83A82] text-white font-bold py-3 px-4 rounded-xl transition-all shadow-md active:scale-[0.98] text-[13px] cursor-pointer">
              Appliquer les dimensions
            </button>
          </div>
        )}
      </div>

          {/* STICKY BOTTOM BAR : PRIX & VALIDATION */}
          <div className="absolute bottom-0 left-0 w-full bg-white/95 backdrop-blur-xl border-t border-gray-100 p-4 z-50 flex items-center justify-between shadow-[0_-15px_40px_rgba(0,0,0,0.04)] gap-3">
            
            {/* Colonne Prix (Responsive, sans troncature) */}
            <div className="flex flex-col justify-center whitespace-nowrap shrink-0">
              <div className="flex items-baseline gap-1">
                <span className="text-[20px] xl:text-[22px] leading-none font-black text-gray-900 tracking-tight">
                  {priceTTC.toFixed(2).replace('.', ',')} €
                </span>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">TTC</span>
              </div>
              <span className="text-[11px] font-medium text-gray-400 mt-1">
                Soit {priceHT.toFixed(2).replace('.', ',')} € HT
              </span>
            </div>
        {/* Bouton Validation (Ajusté pour s'adapter à l'espace restant) */}
        <button
          className="w-full max-w-[170px] bg-[#D83A82] hover:bg-[#b02d68] text-white px-4 py-3 rounded-full font-bold text-[12px] sm:text-[13px] shadow-lg shadow-[#D83A82]/30 transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
          onClick={() => alert("Direction le panier WooCommerce !")}
        >
          <span className="whitespace-nowrap">Valider l'enseigne</span>
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </aside>
        )}
      </div>

      <FontSelectorModal
        isOpen={isFontModalOpen}
        onClose={() => setIsFontModalOpen(false)}
        selectedFont={selectedFont}
        onSelectFont={setSelectedFont}
      />
      <OracalModal
        isOpen={isOracalModalOpen}
        onClose={() => setIsOracalModalOpen(false)}
        selectedColor={vinylColor}
        onSelectColor={setVinylColor}
      />
      <RalModal
        isOpen={isRalModalOpen}
        onClose={() => setIsRalModalOpen(false)}
        selectedColor={chantColor}
        onSelectColor={setChantColor}
        title="NUANCIER RAL - COULEUR DES CHANTS"
      />
      <RalModal
        isOpen={isFixationRalModalOpen}
        onClose={() => setIsFixationRalModalOpen(false)}
        selectedColor={fixationColor}
        onSelectColor={setFixationColor}
        title="NUANCIER RAL - COULEUR DES FIXATIONS"
      />
    </div>
  );
}

