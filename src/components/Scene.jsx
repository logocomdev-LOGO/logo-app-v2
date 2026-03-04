import React, { useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line, Html, Bounds, useBounds, Center, DragControls } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { RectAreaLightUniformsLib } from 'three-stdlib';
import * as THREE from 'three';
import EnseigneText from './EnseigneText.jsx';
import EnseigneLogo from './EnseigneLogo.jsx';
import Showroom from './Showroom.jsx';
import DynamicLights from './DynamicLights.jsx';
import StoreFacade from './StoreFacade.jsx';

function AutoFit({ trigger }) {
  const bounds = useBounds();

  useEffect(() => {
    // Passe 1 : rafraîchissement rapide
    const timer1 = setTimeout(() => bounds.refresh().fit(), 50);
    // Passe 2 : sécurité après rendu complet des géométries
    const timer2 = setTimeout(() => bounds.refresh().fit(), 300);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [trigger, bounds]);

  return null;
}

function RectAreaLightSetup() {
  useEffect(() => {
    RectAreaLightUniformsLib.init();
  }, []);
  return null;
}

export default function Scene({
  text,
  depth,
  isLed,
  chantColor,
  fixationDims,
  fixationColor,
  textHeight,
  textDepth,
  logoUrl,
  logoType,
  threshold,
  mode,
  onMetricsChange,
  font,
  fixationType,
  sideFinish,
  activeWallId,
  faceFinish,
  vinylColor,
  bgType = 'default1',
  uploadedBgTexture = null,
  customBgColor, /* ON S'ASSURE QUE CETTE PROP EST BIEN LÀ */
  customWidth,
  facadeWidthCm,
  facadeHeightCm,
  hideMeasurements,
}) {
  const [bbox, setBbox] = React.useState(null);

  const handleMetrics = useCallback((m) => {
    setBbox(m);
    if (onMetricsChange) onMetricsChange(m);
  }, [onMetricsChange]);

  const width = bbox ? bbox.width : 0;
  const height = bbox ? bbox.height : 0;

  // --- VRAIES DIMENSIONS 3D DE L'OBJET DANS LA SCÈNE ---
  // Le texte est à l'échelle 1:1. Le logo est mis à l'échelle 0.02 dans son composant.
  const trueHeight3D = mode === 'logo' ? height * 0.02 : (height || 12);
  const trueWidth3D = mode === 'logo' ? width * 0.02 : width;

  // Les lignes de mesures utilisent désormais la vraie taille 3D pour encadrer parfaitement l'objet
  const visualWidth = trueWidth3D;
  const activeVisualHeight = trueHeight3D;

  // --- CALCUL DES CM POUR L'AFFICHAGE UI ---
  const displayHeightCm = textHeight || 10;
  const displayWidthCm = customWidth
    ? Number(customWidth)
    : width && height
    ? (width / height) * displayHeightCm
    : 0;

  // --- RATIO MAGIQUE UNIVERSEL (FAÇADE & FIXATIONS) ---
  // On divise la vraie hauteur 3D par la hauteur demandée en cm
  const cmToUnits =
    displayHeightCm > 0 && trueHeight3D > 0
      ? trueHeight3D / displayHeightCm
      : 0.1;

  // --- POSITIONNEMENT INTELLIGENT DE L'ENSEIGNE (ANCRAGE) ---
  // Le plafond de Showroom.jsx est à Y = +9, le sol est à Y = -9.
  let signYOffset = 0;

  if (fixationType === 'plafond') {
    const clearanceCm =
      fixationDims?.clearance != null
        ? fixationDims.clearance
        : displayHeightCm * 0.5;
    const clearance3D = clearanceCm * cmToUnits;
    const totalUpwardExtension = activeVisualHeight / 2 + clearance3D;
    signYOffset = 9 - totalUpwardExtension;
  } else if (fixationType === 'sol' || fixationType === 'base') {
    const clearanceCm =
      fixationDims?.clearance != null
        ? fixationDims.clearance
        : displayHeightCm * 0.5;
    const clearance3D = clearanceCm * cmToUnits;
    const totalDownwardExtension = activeVisualHeight / 2 + clearance3D;
    signYOffset = -9 + totalDownwardExtension;
  }

  // --- CALCUL DU DÉZOOM MAXIMAL (POUR LA FAÇADE) ---
  // Si une façade est uploadée, on évalue sa taille 3D pour débloquer le zoom arrière.
  const safeFacadeHeight = facadeHeightCm || 300;
  const safeFacadeWidth =
    parseFloat(facadeWidthCm) || safeFacadeHeight * 2;
  const maxFacade3D =
    Math.max(safeFacadeWidth, safeFacadeHeight) * cmToUnits;
  const dynamicMaxDistance =
    bgType === 'upload' && uploadedBgTexture
      ? Math.max(25, maxFacade3D * 1.5)
      : 25;

  // --- STYLES ADAPTATIFS POUR LES MESURES ---
  const lineColor = isLed ? '#ffffff' : '#0f172a';
  const labelBg = isLed ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.8)';
  const labelColor = isLed ? '#ffffff' : '#0f172a';

  // --- CALCUL DYNAMIQUE DU MUR ---
  const currentBgColor = React.useMemo(() => {
    if (bgType === 'color' && customBgColor) {
      return customBgColor; // Couleur de la palette
    }
    // On utilise un vrai gris clair (#E5E7EB) pour que la lumière du jour
    // ne le surexpose pas en blanc pur.
    return '#E5E7EB';
  }, [bgType, customBgColor]);

  return (
    <Canvas
      shadows
      camera={{ position: [0, 0, 2], fov: 45 }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        /* EXPOSITION DYNAMIQUE : Sombre la nuit (0.25), Clair le jour (0.8) */
        toneMappingExposure: isLed ? 0.25 : 0.8,
      }}
    >
      {/* FOND DYNAMIQUE CALCULÉ SUR-MESURE */}
      <color attach="background" args={[currentBgColor]} />

      <RectAreaLightSetup />
      <DynamicLights isLed={isLed} />

      {/* Le showroom reste EN DEHORS de Bounds pour ne pas fausser la boîte */}
      {bgType === 'upload' && uploadedBgTexture ? (
        <StoreFacade 
          textureUrl={uploadedBgTexture} 
          facadeWidthCm={facadeWidthCm}
          facadeHeightCm={facadeHeightCm}
          cmToUnits={cmToUnits}
        />
      ) : (
        <Showroom 
          activeWallId={activeWallId} 
          textWidth={40} 
          bgType={bgType} 
          uploadedBgTexture={uploadedBgTexture} 
          customBgColor={currentBgColor} 
        />
      )}

      {/* --- NOUVEAU BLOC BOUNDS + MESURES --- */}
      <Bounds observe margin={1.5} damping={6}>
        <AutoFit trigger={`${fixationType}-${text}-${font}-${mode}-${logoUrl || ''}-${mode}`} />
    {(() => {
      // On englobe l'enseigne ET ses mesures dans le même groupe
      const ContentGroup = (
        <group position={[0, signYOffset, -28]}>
          
          {/* 1. L'ENSEIGNE */}
          <Center key={`${text}-${font}-${mode}`}>
            <group>
              {mode === 'logo' && logoUrl ? (
                <EnseigneLogo
                  fileUrl={logoUrl}
                  fileType={logoType}
                  depth={textDepth || depth}
                  isLed={isLed}
                  chantColor={chantColor}
                  threshold={threshold}
                  onMetrics={handleMetrics}
                  sideFinish={sideFinish}
                  faceFinish={faceFinish}
                  vinylColor={vinylColor}
                  /* --- NOUVELLES PROPS AJOUTÉES --- */
                  fixationType={fixationType}
                  fixationDims={fixationDims}
                  fixationColor={fixationColor}
                  realHeightCm={textHeight || 10}
                />
              ) : (
                <EnseigneText
                  text={text}
                  depth={textDepth || depth}
                  isLed={isLed}
                  chantColor={chantColor}
                  onMetrics={handleMetrics}
                  font={font}
                  sideFinish={sideFinish}
                  faceFinish={faceFinish}
                  vinylColor={vinylColor}
                  fixationType={fixationType}
                  fixationDims={fixationDims}
                  fixationColor={fixationColor}
                  textHeight={12}
                  realHeightCm={textHeight || 10} /* NOUVELLE PROP : La vraie taille en cm */
                  textDepth={textDepth}
                />
              )}
            </group>
          </Center>
          {/* 2. LES LIGNES DE MESURES (Crochets architecte attachés à l'enseigne) */}
          {bbox && !hideMeasurements && (
            <group position={[0, bbox.centerY ?? 0, 0.1]}>
              {/* Ligne de Largeur (Bas) */}
              <Line
                points={[
                  [-visualWidth / 2, -activeVisualHeight / 2 - 0.4, 0],
                  [-visualWidth / 2, -activeVisualHeight / 2 - 0.8, 0],
                  [visualWidth / 2, -activeVisualHeight / 2 - 0.8, 0],
                  [visualWidth / 2, -activeVisualHeight / 2 - 0.4, 0],
                ]}
                color={lineColor}
                lineWidth={2}
              />
              <Html position={[0, -activeVisualHeight / 2 - 0.8, 0]} center>
                <div style={{
                  background: labelBg, color: labelColor, padding: '3px 8px',
                  borderRadius: '6px', fontSize: '12px', fontWeight: 'bold',
                  backdropFilter: 'blur(4px)', whiteSpace: 'nowrap',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.15)', border: `1px solid ${lineColor}`
                }}>
                  {displayWidthCm.toFixed(1)} cm
                </div>
              </Html>
              {/* Ligne de Hauteur (Droite) */}
              <Line
                points={[
                  [visualWidth / 2 + 0.4, -activeVisualHeight / 2, 0],
                  [visualWidth / 2 + 0.8, -activeVisualHeight / 2, 0],
                  [visualWidth / 2 + 0.8, activeVisualHeight / 2, 0],
                  [visualWidth / 2 + 0.4, activeVisualHeight / 2, 0],
                ]}
                color={lineColor}
                lineWidth={2}
              />
              <Html position={[visualWidth / 2 + 0.8, 0, 0]} center>
                <div style={{
                  background: labelBg, color: labelColor, padding: '3px 8px',
                  borderRadius: '6px', fontSize: '12px', fontWeight: 'bold',
                  backdropFilter: 'blur(4px)', whiteSpace: 'nowrap',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.15)', border: `1px solid ${lineColor}`
                }}>
                  {displayHeightCm.toFixed(1)} cm
                </div>
              </Html>
            </group>
          )}
        </group>
      );
      // Si on est en mode Drag (Upload), on rend TOUT le groupe déplaçable
      return bgType === 'upload' && uploadedBgTexture ? (
        <DragControls axisLock="z">{ContentGroup}</DragControls>
      ) : (
        ContentGroup
      );
    })()}
  </Bounds>

      <OrbitControls
        makeDefault
        enablePan={false} /* Bloque le glissement latéral */
        
        /* Zoom parfaitement calibré pour rester dans la pièce ou voir la façade */
        minDistance={10} 
        maxDistance={dynamicMaxDistance} /* NOUVELLE LIMITE DYNAMIQUE */
        
        /* Rotation horizontale verrouillée à 50° pour ne jamais voir les bords */
        minAzimuthAngle={-Math.PI / 3.5}
        maxAzimuthAngle={Math.PI / 3.5}
        
        /* Rotation verticale verrouillée */
        minPolarAngle={Math.PI / 2.5}
        maxPolarAngle={Math.PI / 1.8}
        
        target={[0, (bbox?.centerY ?? 0) + signYOffset, -28]}
      />

      <EffectComposer disableNormalPass>
        <Bloom
          intensity={isLed ? 1.5 : 0} /* Halo puissant la nuit, désactivé le jour */
          luminanceThreshold={isLed ? 0.5 : 1} /* Attrape plus de lumière la nuit */
          luminanceSmoothing={0.9}
          mipmapBlur /* LE SECRET : Crée un flou doux et réaliste sur les murs */
        />
      </EffectComposer>
    </Canvas>
  );
}

