import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Center, Text3D } from '@react-three/drei';
import * as THREE from 'three';
import { FONTS_MAP, DEFAULT_FONT } from '../constants/fonts';
import Fixations3D from './Fixations3D.jsx';

function calculateRawMetrics(geometry) {
  let totalLength = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const updateBounds = (points) => {
    for (let i = 0; i < points.length; i++) {
      if (points[i].x < minX) minX = points[i].x;
      if (points[i].x > maxX) maxX = points[i].x;
      if (points[i].y < minY) minY = points[i].y;
      if (points[i].y > maxY) maxY = points[i].y;
    }
  };

  try {
    const shapes = geometry.parameters?.shapes || geometry.parameters?.options?.shapes;
    if (shapes) {
      const shapeArray = Array.isArray(shapes) ? shapes : [shapes];
      shapeArray.forEach((shape) => {
        // Contour extérieur (Haute résolution)
        if (typeof shape.getPoints === 'function') {
          const points = shape.getPoints(50);
          updateBounds(points);
          for (let i = 1; i < points.length; i++) {
            totalLength += points[i].distanceTo(points[i - 1]);
          }
        }
        // Trous internes (Haute résolution)
        if (shape.holes && Array.isArray(shape.holes)) {
          shape.holes.forEach((hole) => {
            if (typeof hole.getPoints === 'function') {
              const holePoints = hole.getPoints(50);
              updateBounds(holePoints);
              for (let i = 1; i < holePoints.length; i++) {
                totalLength += holePoints[i].distanceTo(holePoints[i - 1]);
              }
            }
          });
        }
      });
    }
    if (totalLength > 0) {
      return {
        perimeter: totalLength,
        height: maxY - minY,
        width: maxX - minX,
      };
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('Calcul vectoriel échoué', err);
  }

  // Fallback
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox;
  if (bb) {
    return {
      perimeter: (bb.max.x - bb.min.x + bb.max.y - bb.min.y) * 2 * 1.8,
      height: bb.max.y - bb.min.y,
      width: bb.max.x - bb.min.x,
    };
  }
  return { perimeter: 0, height: 1, width: 1 };
}

const HALO_INTENSITY_LED = 180;
const HALO_DISTANCE = 30;
const LERP_FACTOR = 0.08;

export default function EnseigneText({
  text,
  depth,
  isLed,
  chantColor,
  onMetrics,
  font = DEFAULT_FONT,
  sideFinish = 'painted',
  frontColor,
  faceFinish = 'standard',
  vinylColor,
  fixationType,
  fixationDims,
  fixationColor,
  textHeight = 30,
  realHeightCm, /* NOUVEAU */
  textDepth = 7,
}) {
  const textRef = useRef();
  const groupRef = useRef();
  const pointLightRef = useRef();
  const haloIntensityRef = useRef(isLed ? HALO_INTENSITY_LED : 0);
  const [textSize, setTextSize] = useState({ width: 0, height: 0, depth: 0 });
  const [textCenter, setTextCenter] = useState(new THREE.Vector3(0, 0, 0));

  const fontUrl = FONTS_MAP[font] || FONTS_MAP[DEFAULT_FONT];

  useEffect(() => {
    let isMounted = true;

    const measureText = () => {
      if (!textRef.current || !isMounted) return;

      // 1. Taille monde (réelle, affichée à l'écran)
      const box = new THREE.Box3().setFromObject(textRef.current);
      const newSize = new THREE.Vector3();
      box.getSize(newSize);

      // Sécurité d'attente
      if (newSize.x === 0 || newSize.y === 0 || isNaN(newSize.x)) {
        setTimeout(measureText, 100);
        return;
      }

      const newCenter = new THREE.Vector3();
      box.getCenter(newCenter);
      setTextSize({ width: newSize.x, height: newSize.y, depth: newSize.z });
      setTextCenter(newCenter);

      if (onMetrics) {
        // 3. Mesure du périmètre brut ET des dimensions 2D pures
        const geometry = textRef.current.geometry;
        const rawMetrics = calculateRawMetrics(geometry);

        // 4. LE RATIO TROMPE-L'ŒIL V2 (Correction du Biseau 3D) :
        const unitToCm = 10;
        // On utilise la VRAIE hauteur 2D (sans le biseau 3D de l'enseigne)
        const pure2DHeightCm = rawMetrics.height * unitToCm;
        // On calcule le coefficient d'agrandissement vers la réalité
        const scaleRatio = realHeightCm / pure2DHeightCm;

        // On applique ce coefficient au périmètre brut !
        const truePerimeter = rawMetrics.perimeter * scaleRatio;
        // 5. Envoi des vraies métriques calculées dynamiquement
        onMetrics({
          width: newSize.x,
          height: newSize.y,
          widthCm: (rawMetrics.width * unitToCm) * scaleRatio, // La vraie largeur physique 2D
          heightCm: realHeightCm,
          perimeter: truePerimeter,
          perimeterCm: truePerimeter * unitToCm,
          type: 'text',
        });
      }
    };

    const timer = setTimeout(measureText, 100);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [text, fontUrl, textHeight, textDepth, onMetrics]);
  // Finition standard peinte par défaut
  const sideRoughness = 0.8;
  const sideMetalness = 0.1;
  
  // Couleur de la face avant selon la finition
  const faceColor = faceFinish === 'vinyl' && vinylColor ? vinylColor.hex : '#ffffff';
  const faceEmissive = isLed ? faceColor : '#000000';
  
  // NOUVEAU : On booste considérablement l'intensité si c'est un vinyle coloré pour forcer le Bloom
  const faceEmissiveIntensity = isLed ? (faceFinish === 'vinyl' ? 5.5 : 1.5) : 0;
  
  // Couleur du halo : teinte chaude type blanc chaud (#FFEA80), ou couleur de la face si vinyl
  const haloColor = faceFinish === 'vinyl' && vinylColor ? vinylColor.hex : (frontColor || (chantColor?.hex) || '#FFEA80');
  const targetHaloIntensity = isLed ? HALO_INTENSITY_LED : 0;

  useFrame(() => {
    if (!pointLightRef.current) return;
    // Zéro absolu quand LED éteint : pas de fuite de lumière
    if (!isLed) {
      haloIntensityRef.current = 0;
      pointLightRef.current.intensity = 0;
      return;
    }
    haloIntensityRef.current = THREE.MathUtils.lerp(
      haloIntensityRef.current,
      targetHaloIntensity,
      LERP_FACTOR
    );
    pointLightRef.current.intensity = haloIntensityRef.current;
  });

  return (
    <Center>
      <group>
        <group ref={groupRef}>
          <Text3D
            key={`text-${text}-${textHeight}-${textDepth}-${fontUrl}`}
            ref={textRef}
            font={fontUrl}
            size={(textHeight || 30) / 10}
            height={(textDepth || depth || 7) / 10}
            curveSegments={32}
            bevelEnabled
            bevelThickness={0.2}
            bevelSize={0.1}
            bevelSegments={5}
            castShadow
          >
            {text || 'LOGO ENSEIGNE'}
            <meshStandardMaterial
              attach="material-0"
              color={faceColor}
              emissive={faceEmissive}
              emissiveIntensity={faceEmissiveIntensity} /* NOUVELLE VALEUR DYNAMIQUE */
              roughness={0.2}
              metalness={0.3}
            />
            <meshStandardMaterial
              attach="material-1"
              color={chantColor?.hex || '#111827'}
              emissive="#000000"
              emissiveIntensity={0}
              roughness={sideRoughness}
              metalness={sideMetalness}
            />
          </Text3D>
          <Fixations3D
            type={fixationType}
            size={textSize}
            chantColor={chantColor}
            fixationDims={fixationDims}
            fixationColor={fixationColor}
            realHeightCm={realHeightCm || textHeight} /* NOUVEAU */
          />
        </group>
        <pointLight
          ref={pointLightRef}
          position={[0, 0, -3]}
          color={haloColor}
          intensity={isLed ? HALO_INTENSITY_LED : 0}
          distance={HALO_DISTANCE}
          decay={2}
        />
      </group>
    </Center>
  );
}


