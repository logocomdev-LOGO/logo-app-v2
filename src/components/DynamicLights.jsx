import React, { useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';

const LERP_FACTOR = 0.08;

export default function DynamicLights({ isLed }) {
  const ambientRef = useRef();
  const directionalRef = useRef();
  const [envIntensity, setEnvIntensity] = useState(isLed ? 0.1 : 0.8);

  // En mode nuit (isLed true), on plonge quasiment tout dans le noir :
  // - Ambient presque nul
  // - Directionnelle très faible
  // - Environnement HDR très atténué
  const targetAmbient = isLed ? 0.02 : 0.7;
  const targetDirectional = isLed ? 0.1 : 1.0;
  const targetEnv = isLed ? 0.1 : 0.8;

  const envRef = useRef(envIntensity);

  // Synchroniser envRef quand isLed change (pour réinitialiser la valeur de départ du lerp)
  useEffect(() => {
    const target = isLed ? 0.1 : 0.8;
    envRef.current = target;
    // Ne pas appeler setEnvIntensity ici pour éviter les re-renders, useFrame s'en chargera
  }, [isLed]);

  useFrame(() => {
    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        targetAmbient,
        LERP_FACTOR
      );
    }
    if (directionalRef.current) {
      directionalRef.current.intensity = THREE.MathUtils.lerp(
        directionalRef.current.intensity,
        targetDirectional,
        LERP_FACTOR
      );
    }
    const nextEnv = THREE.MathUtils.lerp(envRef.current, targetEnv, LERP_FACTOR);
    envRef.current = nextEnv;
    if (Math.abs(nextEnv - envIntensity) > 0.005) {
      setEnvIntensity(nextEnv);
    }
  });

  return (
    <>
      <Environment preset="apartment" environmentIntensity={envIntensity} />
      <ambientLight ref={ambientRef} intensity={isLed ? 0.02 : 0.7} />
      <directionalLight
        ref={directionalRef}
        position={[5, 7, 5]}
        intensity={isLed ? 0.1 : 1.0}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
    </>
  );
}
