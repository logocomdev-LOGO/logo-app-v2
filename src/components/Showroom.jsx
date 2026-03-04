import React from 'react';
import { useTexture, MeshReflectorMaterial } from '@react-three/drei';

const ROOM_DEPTH = 60; // Profondeur de la pièce
const ROOM_HEIGHT = 18; // Hauteur des murs

function BackWallWithTexture({ url, roomWidth }) {
  const texture = useTexture(url);
  return (
    <mesh position={[0, 0, -ROOM_DEPTH / 2]} receiveShadow>
      <planeGeometry args={[roomWidth, ROOM_HEIGHT]} />
      <meshStandardMaterial map={texture} roughness={0.8} metalness={0} />
    </mesh>
  );
}

export default function Showroom({
  activeWallId = 'off_white',
  textWidth = 0,
  bgType = 'default1',
  uploadedBgTexture = null,
  customBgColor = '#E2E4E9', // La fameuse couleur dynamique !
}) {
  // Largeur de la pièce
  const roomWidth = Math.max(40, (textWidth || 0) + 10) * 0.8;
  const showTextureWall = bgType === 'upload' && uploadedBgTexture;

  return (
    <>
      {/* Mur du fond */}
      {showTextureWall ? (
        <BackWallWithTexture url={uploadedBgTexture} roomWidth={roomWidth} />
      ) : (
        <mesh position={[0, 0, -ROOM_DEPTH / 2]} receiveShadow>
          <planeGeometry args={[roomWidth, ROOM_HEIGHT]} />
          <meshStandardMaterial color={customBgColor} roughness={0.9} metalness={0} />
        </mesh>
      )}

      {/* Mur gauche */}
      <mesh position={[-roomWidth / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color={customBgColor} roughness={0.9} metalness={0} />
      </mesh>
      {/* Mur droit */}
      <mesh position={[roomWidth / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[ROOM_DEPTH, ROOM_HEIGHT]} />
        <meshStandardMaterial color={customBgColor} roughness={0.9} metalness={0} />
      </mesh>
      {/* Mur avant (derrière la caméra) */}
      <mesh position={[0, 0, ROOM_DEPTH / 2]} rotation={[0, Math.PI, 0]} receiveShadow>
        <planeGeometry args={[roomWidth, ROOM_HEIGHT]} />
        <meshStandardMaterial color={customBgColor} roughness={0.9} metalness={0} />
      </mesh>
      {/* Plafond */}
      <mesh position={[0, ROOM_HEIGHT / 2, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[roomWidth, ROOM_DEPTH]} />
        <meshStandardMaterial color={customBgColor} roughness={0.9} metalness={0} />
      </mesh>
      {/* Sol avec reflets (Inchangé) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -ROOM_HEIGHT / 2, 0]} receiveShadow>
        <planeGeometry args={[roomWidth, ROOM_DEPTH]} />
        <MeshReflectorMaterial
          blur={[300, 100]}
          resolution={1024}
          mixBlur={1}
          mixStrength={1.5}
          roughness={1}
          depthScale={1.2}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#2c2c2c"
          metalness={0.5}
          mirror={0.4}
        />
      </mesh>
    </>
  );
}
