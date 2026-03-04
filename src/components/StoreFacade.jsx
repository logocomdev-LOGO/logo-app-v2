import React, { useState, useEffect } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

export default function StoreFacade({
  textureUrl,
  facadeWidthCm,
  facadeHeightCm = 300,
  cmToUnits = 0.1,
}) {
  const texture = useTexture(textureUrl);
  const [aspectRatio, setAspectRatio] = useState(1);

  useEffect(() => {
    if (texture && texture.image) {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
      setAspectRatio(texture.image.width / texture.image.height);
    }
  }, [texture]);

  // --- CALCUL DE L'ÉCHELLE RÉELLE ---
  // 1. On sécurise les valeurs (fallback à 300cm si vide ou invalide)
  const safeHeightCm = parseFloat(facadeHeightCm) || 300;
  const parsedWidthCm = parseFloat(facadeWidthCm);
  const hasValidWidth =
    !Number.isNaN(parsedWidthCm) && parsedWidthCm > 0;
  const safeWidthCm = hasValidWidth ? parsedWidthCm : undefined;

  // 2. On applique le ratio magique : 1cm réel = X unités 3D
  let finalHeight = safeHeightCm * cmToUnits;

  // 3. Largeur : Soit forcée par l'utilisateur, soit déduite de l'image
  let finalWidth = safeWidthCm
    ? safeWidthCm * cmToUnits
    : finalHeight * aspectRatio;

  // --- CALCUL DES POSITIONS (Sans marge, fusion parfaite) ---
  // On décale toujours le bloc entier vers le bas pour que le texte (à Y=0)
  // apparaisse dans les 20% supérieurs de la façade.
  const centerY = -finalHeight * 0.3;

  const buildingDepth = 10;

  // Le bas du bâtiment pour poser le trottoir pile au niveau du sol
  const buildingBottom = centerY - finalHeight / 2;

  return (
    <group position={[0, 0, -30]}>
      {/* 1. LA FAÇADE (Image client à 100% de la surface) */}
      <mesh position={[0, centerY, 0]} receiveShadow>
        <planeGeometry args={[finalWidth, finalHeight]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.8}
          metalness={0.1}
        />
      </mesh>

      {/* 2. LE BLOC BÂTIMENT (Mêmes dimensions X/Y exactes que la façade) */}
      <mesh
        position={[0, centerY, -buildingDepth / 2 - 0.05]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[finalWidth, finalHeight, buildingDepth]} />
        <meshStandardMaterial
          color="#3a3a3a"
          roughness={0.95}
          metalness={0.05}
        />
      </mesh>

      {/* 3. L'ENVIRONNEMENT (Trottoir) */}
      <mesh
        position={[0, buildingBottom, 20]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[finalWidth * 4, 100]} />
        <meshStandardMaterial color="#1a1a1a" roughness={1} />
      </mesh>

      {/* Lumière d'ambiance pour bien voir la maquette */}
      <hemisphereLight
        intensity={0.4}
        groundColor="#1a1a1a"
        skyColor="#ffffff"
      />
    </group>
  );
}

