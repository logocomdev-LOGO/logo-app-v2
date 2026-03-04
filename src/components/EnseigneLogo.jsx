import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { ExtrudeGeometry, TextureLoader } from 'three';
import * as ImageTracer from 'imagetracerjs';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Fixations3D from './Fixations3D.jsx';

const BASE_EXTRUDE_SETTINGS = {
  bevelEnabled: false,
};

function useTexture(url) {
  const { gl } = useThree();
  const [texture, setTexture] = useState(null);

  useEffect(() => {
    if (!url) return;
    let canceled = false;
    const loader = new TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      url,
      (tex) => {
        if (!canceled) {
          tex.anisotropy = gl.capabilities.getMaxAnisotropy?.() || 1;
          setTexture(tex);
        }
      },
      undefined,
      () => {
        if (!canceled) setTexture(null);
      }
    );
    return () => {
      canceled = true;
    };
  }, [url, gl]);

  return texture;
}

function LogoSpinner() {
  const ref = useRef();
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.z += delta * 2;
  });

  return (
    <mesh ref={ref}>
      <torusGeometry args={[0.8, 0.12, 16, 32]} />
      <meshStandardMaterial
        color="#9ca3af"
        emissive="#e5e7eb"
        emissiveIntensity={0.7}
        roughness={0.4}
      />
    </mesh>
  );
}

function extractPathColor(path, fallbackColor) {
  const styleFill = path.userData?.style?.fill;
  let baseColor = null;

  if (styleFill && styleFill !== 'none') {
    baseColor = styleFill;
  } else if (path.color) {
    if (typeof path.color === 'string') {
      baseColor = path.color;
    } else if (path.color.isColor && path.color.getHexString) {
      baseColor = `#${path.color.getHexString()}`;
    }
  }

  if (!baseColor) baseColor = fallbackColor;

  const lower = String(baseColor).toLowerCase();
  if (
    lower === '#000' ||
    lower === '#000000' ||
    lower === 'black' ||
    lower === 'rgb(0,0,0)'
  ) {
    return fallbackColor;
  }

  return baseColor;
}

async function loadSvgFromUrl(url) {
  const loader = new SVGLoader();
  const response = await fetch(url);
  const text = await response.text();
  return loader.parse(text);
}

function processImageToSvg(url, threshold) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, w, h);
      const data = imgData.data;
      // --- IA CHROMATIC DETECTOR (Le vrai "Fond Vert") ---
      // 1. On prélève les 4 coins de l'image pour deviner la couleur de fond
      const getP = (x, y) => {
        const idx = (y * w + x) * 4;
        return {
          r: data[idx],
          g: data[idx + 1],
          b: data[idx + 2],
          a: data[idx + 3],
        };
      };
      const corners = [
        getP(0, 0),
        getP(w - 1, 0),
        getP(0, h - 1),
        getP(w - 1, h - 1),
      ];
      const bg = corners[0]; // On prend le coin Haut-Gauche comme référence

      let matchCount = 0;
      for (let i = 1; i < 4; i++) {
        const diff =
          Math.abs(bg.r - corners[i].r) +
          Math.abs(bg.g - corners[i].g) +
          Math.abs(bg.b - corners[i].b);
        if (diff < 50) matchCount++; // Si la couleur est très proche
      }
      // Si au moins 2 autres coins ont la même couleur, on est sûr que c'est un fond uni (JPG)
      const hasSolidBg = matchCount >= 2;
      const tolerance = 65; // Tolérance très large pour pulvériser les artefacts JPG
      for (let i = 0; i < data.length; i += 4) {
        // A. Nettoyage des PNG sales (Pixels quasi-transparents)
        if (data[i + 3] < 30) {
          // ON MET EN BLANC TRANSPARENT (Et non noir)
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
          data[i + 3] = 0;
          continue;
        }

        // B. Désintégration du fond détecté (JPG)
        if (hasSolidBg) {
          const diff =
            Math.abs(data[i] - bg.r) +
            Math.abs(data[i + 1] - bg.g) +
            Math.abs(data[i + 2] - bg.b);
          if (diff < tolerance) {
            // ON MET EN BLANC TRANSPARENT (Pour ne pas fusionner avec les logos noirs)
            data[i] = 255;
            data[i + 1] = 255;
            data[i + 2] = 255;
            data[i + 3] = 0;
          }
        }
      }
      // --- VECTORISATION MAGIQUE ---
      const svgString = ImageTracer.imagedataToSVG(imgData, {
        ltres: 1, // Lissage des lignes droites
        qtres: 1, // Lissage des courbes
        pathomit: 40, // DÉTRUIT les miettes (évite les petits bouts de placo volants)
        numberofcolors: 8, // Simplifie les couleurs pour garantir un aplat parfait
        linefilter: true,
      });
      resolve(svgString);
    };
    img.onerror = reject;
    img.src = url;
  });
}

// NOTE: Le calcul vectoriel pur est désormais réalisé directement dans le useMemo des géométries.

export default function EnseigneLogo({
  fileUrl,
  fileType,
  depth,
  isLed,
  chantColor,
  threshold,
  onMetrics,
  sideFinish = 'painted',
  faceFinish = 'standard',
  vinylColor,
  /* NOUVELLES PROPS */
  fixationType,
  fixationDims,
  fixationColor,
  realHeightCm,
}) {
  const [logoData, setLogoData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const texture = useTexture(fileUrl);

  useEffect(() => {
    if (!fileUrl) {
      setLogoData(null);
      setError(null);
      return;
    }

    let cancelled = false;
    const kind = fileType === 'svg' ? 'svg' : 'image';
    const loader = new SVGLoader();

    async function buildFromSvgData(svgData) {
      const items = [];

      svgData.paths.forEach((path) => {
        // --- FILTRE UNIQUE : Rejeter les zones transparentes ---
        const opacity = path.userData?.style?.opacity;
        const fillOpacity = path.userData?.style?.fillOpacity;
        const fill = path.userData?.style?.fill;

        if (
          opacity === 0 ||
          fillOpacity === 0 ||
          fill === 'none' ||
          fill === 'transparent'
        ) {
          return;
        }

        const shapes = SVGLoader.createShapes(path);
        if (!shapes.length) return;

        const pathColor = extractPathColor(
          path,
          chantColor?.hex || '#ffffff'
        );

        items.push({
          shapes,
          color: pathColor,
        });
      });

      return { kind, items };
    }

    async function load() {
      try {
        setLoading(true);
        setError(null);

        let svgData;
        if (kind === 'svg') {
          svgData = await loadSvgFromUrl(fileUrl);
        } else {
          const svgString = await processImageToSvg(fileUrl, threshold);
          svgData = loader.parse(svgString);
        }

        if (cancelled || !svgData) return;

        const built = await buildFromSvgData(svgData);
        if (!cancelled) {
          setLogoData(built);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e);
          setLogoData(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [fileUrl, fileType, chantColor, threshold]);

  const geometries = useMemo(() => {
    if (!logoData || !logoData.items.length) return [];
    
    const depthValue = (depth || 7) * 5;
    const extruded = [];
    
    // 1. Extraction et mesure de toutes les formes 2D pures
    const shapeDatas = [];
    let globalMinX = Infinity, globalMinY = Infinity, globalMaxX = -Infinity, globalMaxY = -Infinity;
    logoData.items.forEach(({ shapes, color: itemColor }) => {
      shapes.forEach((shape) => {
        const points = shape.getPoints(50);
        if (points.length === 0) return;
        let sMinX = Infinity, sMinY = Infinity, sMaxX = -Infinity, sMaxY = -Infinity;
        // 1. Calcul strict de la Bounding Box avec les points
        for (let i = 0; i < points.length; i++) {
          const p = points[i];
          if (p.x < sMinX) sMinX = p.x;
          if (p.y < sMinY) sMinY = p.y;
          if (p.x > sMaxX) sMaxX = p.x;
          if (p.y > sMaxY) sMaxY = p.y;
        }
        // 2. Calcul Mathématique EXACT du périmètre (Courbes de Bézier pures)
        let perimeter = shape.getLength();
        // 3. Ajout du périmètre EXACT des trous internes
        if (shape.holes) {
          shape.holes.forEach((hole) => {
            perimeter += hole.getLength();
          });
        }
        const sArea = (sMaxX - sMinX) * (sMaxY - sMinY);
        shapeDatas.push({ shape, color: itemColor, sArea, perimeter, sMinX, sMaxX, sMinY, sMaxY });
        globalMinX = Math.min(globalMinX, sMinX);
        globalMinY = Math.min(globalMinY, sMinY);
        globalMaxX = Math.max(globalMaxX, sMaxX);
        globalMaxY = Math.max(globalMaxY, sMaxY);
      });
    });
    if (globalMinX === Infinity) return [];
    // 2. IA DE NETTOYAGE : Suppression automatique du fond
    const globalArea = (globalMaxX - globalMinX) * (globalMaxY - globalMinY);
    const validShapeDatas = shapeDatas.filter((sd) => {
      // Si la forme couvre plus de 90% du canvas global ET qu'il y a d'autres éléments, c'est une plaque de fond !
      if (shapeDatas.length > 1 && sd.sArea > globalArea * 0.90) {
        return false; 
      }
      return true;
    });
    if (validShapeDatas.length === 0) return [];
    // 3. Recalcul des limites propres (sans le fond)
    let vMinX = Infinity, vMinY = Infinity, vMaxX = -Infinity, vMaxY = -Infinity;
    validShapeDatas.forEach((sd) => {
      vMinX = Math.min(vMinX, sd.sMinX);
      vMinY = Math.min(vMinY, sd.sMinY);
      vMaxX = Math.max(vMaxX, sd.sMaxX);
      vMaxY = Math.max(vMaxY, sd.sMaxY);
    });
    // 4. Normalisation 3D (Échelle interne)
    const currentHeight = vMaxY - vMinY;
    const normalizeScale = currentHeight > 0 ? (150 / currentHeight) : 1;
    const offsetX = (vMinX + vMaxX) / 2;
    const offsetY = (vMinY + vMaxY) / 2;
    // 5. Création Géométries + Transmission du vrai périmètre
    validShapeDatas.forEach((sd) => {
      const geometry = new ExtrudeGeometry(sd.shape, {
        ...BASE_EXTRUDE_SETTINGS,
        depth: depthValue,
      });
      geometry.translate(-offsetX, -offsetY, 0);
      geometry.scale(normalizeScale, normalizeScale, 1);
      
      extruded.push({ 
        geometry, 
        color: sd.color,
        scaledPerimeter: sd.perimeter * normalizeScale // Prémultiplié par l'échelle 3D !
      });
    });
    return extruded;
  }, [logoData, depth]);

  // Calcul de la taille de la boîte pour proportionner les fixations
  const logoSize = useMemo(() => {
    if (!geometries.length) return null;
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    geometries.forEach(({ geometry }) => {
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      const bb = geometry.boundingBox;
      minX = Math.min(minX, bb.min.x);
      minY = Math.min(minY, bb.min.y);
      maxX = Math.max(maxX, bb.max.x);
      maxY = Math.max(maxY, bb.max.y);
    });
    if (minX === Infinity) return null;
    return { width: maxX - minX, height: maxY - minY, depth: (depth || 7) * 5 };
  }, [geometries, depth]);

  React.useEffect(() => {
    if (!onMetrics || !geometries.length) return;
    
    const timeoutId = setTimeout(() => {
      let totalPerimeter = 0;
      let globalMinX = Infinity, globalMinY = Infinity, globalMaxX = -Infinity, globalMaxY = -Infinity;
      geometries.forEach((item) => {
        totalPerimeter += item.scaledPerimeter || 0;
        
        item.geometry.computeBoundingBox();
        const bb = item.geometry.boundingBox;
        if (!bb) return;
        
        globalMinX = Math.min(globalMinX, bb.min.x);
        globalMinY = Math.min(globalMinY, bb.min.y);
        globalMaxX = Math.max(globalMaxX, bb.max.x);
        globalMaxY = Math.max(globalMaxY, bb.max.y);
      });
      if (globalMinX === Infinity) return;
      const rawWidth = globalMaxX - globalMinX;
      const rawHeight = globalMaxY - globalMinY;
      
      const unitToCm = 10;
      const pure2DHeightCm = rawHeight * unitToCm;
      const safeRealHeight = realHeightCm || 10;
      
      // LE RATIO TROMPE-L'ŒIL FINAL
      const scaleRatio = pure2DHeightCm > 0 ? (safeRealHeight / pure2DHeightCm) : 1;
      const truePerimeter = totalPerimeter * scaleRatio;
      onMetrics({
        width: rawWidth,
        height: rawHeight,
        widthCm: (rawWidth * unitToCm) * scaleRatio,
        heightCm: safeRealHeight,
        perimeter: truePerimeter,
        perimeterCm: truePerimeter * unitToCm,
        type: 'logo',
      });
    }, 100); 
    return () => clearTimeout(timeoutId);
  }, [geometries, realHeightCm, onMetrics]);

  const haloLightRef = React.useRef();
  const haloIntensityRef = React.useRef(isLed ? 4 : 0);
  const targetHaloIntensity = isLed ? 4 : 0;

  // Synchroniser la ref quand isLed change
  React.useEffect(() => {
    haloIntensityRef.current = isLed ? 4 : 0;
  }, [isLed]);

  useFrame(() => {
    if (!haloLightRef.current) return;
    haloIntensityRef.current = THREE.MathUtils.lerp(
      haloIntensityRef.current,
      targetHaloIntensity,
      0.08
    );
    haloLightRef.current.intensity = haloIntensityRef.current;
  });

  if (loading && !geometries.length) {
    return (
      <group scale={[0.02, 0.02, 0.02]}>
        <LogoSpinner />
      </group>
    );
  }

  if (!logoData || !geometries.length || error) {
    return null;
  }

  const scaleFactor = 0.02;
  const sideRoughness = sideFinish === 'metallic' ? 0.2 : 0.8;
  const sideMetalness = sideFinish === 'metallic' ? 0.8 : 0.1;
  
  // --- VERROUILLAGE DES COULEURS DE FACE ---
  // De jour comme de nuit, la face de base DOIT être blanche (ou de la couleur du vinyle)
  const baseFaceColor =
    faceFinish === 'vinyl' && vinylColor ? vinylColor.hex : '#ffffff';

  // La couleur du matériau est TOUJOURS la couleur de base
  const faceColor = baseFaceColor;

  // La lumière émise (qui s'ajoute par-dessus la nuit)
  const faceEmissive = isLed ? baseFaceColor : '#000000';

  // L'intensité du halo/bloom
  const faceEmissiveIntensity = isLed
    ? faceFinish === 'vinyl'
      ? 5.5
      : 1.5
    : 0;
  
  // Couleur du halo (utilise la couleur de la face si vinyl, sinon chantColor)
  const haloColor = faceFinish === 'vinyl' && vinylColor ? vinylColor.hex : (chantColor?.hex || '#ffffff');

  return (
    <group scale={[scaleFactor, -scaleFactor, scaleFactor]}>
      {geometries.map(({ geometry }, index) => {
        const zOffset = -(index * 0.001);
        return (
          <mesh
            key={index}
            geometry={geometry}
            castShadow
            receiveShadow
            position={[0, 0, zOffset]}
          >
            {/* FACE AVANT (Standardisée sans texture image) */}
            <meshStandardMaterial
              attach="material-0"
              color={faceColor}
              emissive={faceEmissive}
              emissiveIntensity={faceEmissiveIntensity}
              roughness={0.2}
              metalness={0.3}
              depthWrite
              depthTest
            />
        
            {/* CHANTS / CÔTÉS (Défaut RAL 9005 : #0A0A0A) */}
            <meshStandardMaterial
              attach="material-1"
              color={chantColor?.hex || '#0A0A0A'}
              emissive="#000000"
              emissiveIntensity={0}
              roughness={sideRoughness}
              metalness={sideMetalness}
              depthWrite
              depthTest
            />
          </mesh>
        );
      })}
      <pointLight
        ref={haloLightRef}
        position={[0, 0, -100]}
        color={haloColor}
        intensity={isLed ? 4 : 0}
        distance={12}
        decay={2}
      />
      
      {/* NOUVEAU : Rendu des fixations proportionnelles */}
      {logoSize && fixationType && fixationType !== 'vrac' && (
        <group 
          scale={[1, -1, 1]} 
          position={[-logoSize.width / 2, logoSize.height / 2, logoSize.depth / 2]}
        >
          <Fixations3D
            type={fixationType}
            size={logoSize}
            chantColor={chantColor}
            fixationDims={fixationDims}
            fixationColor={fixationColor}
            realHeightCm={realHeightCm || 10}
          />
        </group>
      )}
    </group>
  );
}

