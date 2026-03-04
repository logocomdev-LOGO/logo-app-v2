import React from 'react';
import * as THREE from 'three';

const METAL_COLOR = '#1a1a1a';
const METAL_METALNESS = 0.2;
const METAL_ROUGHNESS = 0.6;

export default function Fixations3D({
  type,
  size,
  chantColor,
  fixationDims = {},
  fixationColor,
  realHeightCm = 10, /* NOUVEAU */
}) {
  if (!size || type === 'vrac') return null;

  const { width, height, depth } = size;
  // Épaisseur de l'acier proportionnelle (6% de la hauteur de la lettre)
  const t = Math.max(height * 0.06, 0.5);
  // Position Z : Juste derrière la lettre (collé au dos)
  const zPos = -depth / 2 - t / 2;

  // --- Gestion des dimensions utilisateur (Proportionnelle) ---
  // Ratio dynamique : on divise la taille 3D actuelle de la lettre par la hauteur réelle demandée (en cm).
  const CM_TO_UNITS = size.height / realHeightCm;

  // Largeur par défaut des barres selon le type
  const defaultBarWidth =
    type === 'cotes'
      ? width + height * 1.5
      : type === 'mur'
      ? width + height * 0.2
      : type === 'caisson'
      ? width + height * 0.8
      : width + height * 0.4;

  // Largeur finale : override utilisateur (cm) -> unités 3D
  const finalW =
    fixationDims.width != null && !Number.isNaN(fixationDims.width)
      ? fixationDims.width * CM_TO_UNITS
      : defaultBarWidth;

  // Offset latéral basé sur la largeur finale
  const sideOffset = finalW / 2;

  // Clearance (garde au sol / hauteur caisson)
  const defaultClearance = height * 0.5;
  const finalClearance =
    fixationDims.clearance != null && !Number.isNaN(fixationDims.clearance)
      ? fixationDims.clearance * CM_TO_UNITS
      : defaultClearance;

  // Longueur des potences (demi hauteur de lettre + clearance)
  const legLength = height / 2 + finalClearance;

  // Dimensions des platines de fixation (les pieds plats)
  const footArgs = [t * 3, t * 0.4, t * 3];

  // Décalage du groupe au centre du texte (origine Text3D en bas-gauche)
  return (
    <group position={[width / 2, height / 2, 0]}>
      {/* ATTACHÉ AU PLAFOND */}
      {type === 'plafond' && (
        <>
          <mesh position={[0, 0, zPos]} castShadow receiveShadow>
            <boxGeometry args={[finalW, t, t]} />
            <meshStandardMaterial
              color={fixationColor?.hex || METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
          <mesh
            position={[-sideOffset + t / 2, legLength / 2, zPos]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[t, legLength, t]} />
            <meshStandardMaterial
              color={fixationColor?.hex || METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
          <mesh
            position={[-sideOffset + t / 2, legLength, zPos]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={footArgs} />
            <meshStandardMaterial
              color={fixationColor?.hex || METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
          <mesh
            position={[sideOffset - t / 2, legLength / 2, zPos]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[t, legLength, t]} />
            <meshStandardMaterial
              color={fixationColor?.hex || METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
          <mesh
            position={[sideOffset - t / 2, legLength, zPos]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={footArgs} />
            <meshStandardMaterial
              color={fixationColor?.hex || METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
        </>
      )}

      {/* ATTACHÉ SUR LES CÔTÉS */}
      {type === 'cotes' && (
        <>
          <mesh position={[0, 0, zPos]} castShadow receiveShadow>
            <boxGeometry args={[finalW, t, t]} />
            <meshStandardMaterial
              color={fixationColor?.hex || METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
          {/* Platines murales gauche et droite */}
          <mesh
            position={[-(width / 2 + height * 0.75), 0, zPos]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[t * 0.4, t * 4, t * 4]} />
            <meshStandardMaterial
              color={METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
          <mesh
            position={[width / 2 + height * 0.75, 0, zPos]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[t * 0.4, t * 4, t * 4]} />
            <meshStandardMaterial
              color={METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
        </>
      )}

      {/* ATTACHÉ AU MUR (2 Lisses) */}
      {type === 'mur' && (
        <>
          <mesh position={[0, height / 4, zPos]} castShadow receiveShadow>
            <boxGeometry args={[finalW, t, t]} />
            <meshStandardMaterial
              color={fixationColor?.hex || METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
          <mesh position={[0, -height / 4, zPos]} castShadow receiveShadow>
            <boxGeometry args={[finalW, t, t]} />
            <meshStandardMaterial
              color={METAL_COLOR}
              metalness={METAL_METALNESS}
              roughness={METAL_ROUGHNESS}
            />
          </mesh>
        </>
      )}

      {/* FIXÉ SUR CAISSON */}
      {type === 'caisson' && (
        <mesh position={[0, 0, zPos - t]} castShadow receiveShadow>
          {(() => {
            const boxWidth =
              fixationDims.width != null && !Number.isNaN(fixationDims.width)
                ? fixationDims.width * CM_TO_UNITS
                : width + height * 0.8;
            const boxHeight =
              fixationDims.clearance != null &&
              !Number.isNaN(fixationDims.clearance)
                ? fixationDims.clearance * CM_TO_UNITS
                : height + height * 0.8;
            // NOUVEAU : Profondeur verrouillée à 50mm (5cm)
            const boxDepth = 5 * CM_TO_UNITS;

            return (
              <boxGeometry args={[boxWidth, boxHeight, boxDepth]} />
            );
          })()}
          <meshStandardMaterial
            color={fixationColor?.hex || chantColor?.hex || '#222222'}
            roughness={0.8}
            metalness={METAL_METALNESS}
          />
        </mesh>
      )}
    </group>
  );
}
