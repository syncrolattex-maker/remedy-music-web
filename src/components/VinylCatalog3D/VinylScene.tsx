import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { VinylAlbum } from './types';
import { VinylDisc } from './VinylDisc';

interface SceneContentProps {
  albums: VinylAlbum[];
  focusTarget: number;
  spreadTarget: number;
  selectedId: string | null;
  playingAlbumId: string | null;
  isPlaying: boolean;
  isMobile: boolean;
  wasDraggedRef: React.MutableRefObject<boolean>;
  onSelect: (album: VinylAlbum) => void;
  onPlayToggle: (album: VinylAlbum) => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  albums,
  focusTarget,
  spreadTarget,
  selectedId,
  playingAlbumId,
  isPlaying,
  isMobile,
  wasDraggedRef,
  onSelect,
  onPlayToggle,
}) => {
  const { camera } = useThree();
  const focusRef = useRef<number>(focusTarget);
  const spreadRef = useRef<number>(spreadTarget);

  useEffect(() => {
    const targetY = isMobile ? 0.12 : 0.45;
    camera.position.set(0, isMobile ? 0.55 : 0.95, isMobile ? 8.4 : 7.6);
    camera.lookAt(0, targetY, 0);
  }, [camera, isMobile]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    focusRef.current = THREE.MathUtils.damp(focusRef.current, focusTarget, 10, dt);
    spreadRef.current = THREE.MathUtils.damp(spreadRef.current, spreadTarget, 8, dt);

    const targetY = isMobile ? 0.12 : 0.45;
    const camZ = isMobile ? 8.4 : 7.6;
    const camY = isMobile ? 0.55 : 0.95;
    camera.position.y = THREE.MathUtils.damp(camera.position.y, camY, 8, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, camZ, 8, dt);
    camera.lookAt(0, targetY, 0);
  });

  return (
    <>
      {/* Neutral studio lighting that preserves true cover colors */}
      <ambientLight intensity={1.35} color="#ffffff" />
      <directionalLight
        position={[4, 8, 7]}
        intensity={1.25}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#ffffff" />

      {/* Subtle shadow-receiving floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.55, 0]}
        receiveShadow
      >
        <planeGeometry args={[40, 40]} />
        <shadowMaterial transparent opacity={0.32} />
      </mesh>

      {/* Vinyl discs */}
      {albums.map((album, idx) => (
        <VinylDisc
          key={album.id}
          album={album}
          index={idx}
          focusRef={focusRef}
          spreadRef={spreadRef}
          selectedId={selectedId}
          isPlaying={isPlaying && playingAlbumId === album.id && selectedId === album.id}
          isMobile={isMobile}
          wasDraggedRef={wasDraggedRef}
          onSelect={onSelect}
          onPlayToggle={onPlayToggle}
        />
      ))}
    </>
  );
};

interface VinylSceneProps {
  albums: VinylAlbum[];
  focusTarget: number;
  spreadTarget: number;
  selectedId: string | null;
  playingAlbumId: string | null;
  isPlaying: boolean;
  isMobile: boolean;
  wasDraggedRef: React.MutableRefObject<boolean>;
  onSelect: (album: VinylAlbum) => void;
  onPlayToggle: (album: VinylAlbum) => void;
  onBackgroundClick: () => void;
}

export const VinylScene: React.FC<VinylSceneProps> = ({
  albums,
  focusTarget,
  spreadTarget,
  selectedId,
  playingAlbumId,
  isPlaying,
  isMobile,
  wasDraggedRef,
  onSelect,
  onPlayToggle,
  onBackgroundClick,
}) => {
  const [ready, setReady] = useState(false);

  return (
    <div className="relative w-full h-full">
      {!ready && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none z-10">
          <div className="w-10 h-10 border-4 border-zinc-800 border-t-[#FFDE00] rounded-full animate-spin" />
          <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">
            Cargando escena 3D...
          </span>
        </div>
      )}
      <Canvas
        shadows
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{ fov: 42, near: 0.1, far: 50, position: [0, 0.95, 7.6] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        className={`transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'transparent' }}
        onCreated={() => setReady(true)}
        onPointerMissed={() => {
          if (!wasDraggedRef.current) {
            onBackgroundClick();
          }
        }}
      >
        <SceneContent
          albums={albums}
          focusTarget={focusTarget}
          spreadTarget={spreadTarget}
          selectedId={selectedId}
          playingAlbumId={playingAlbumId}
          isPlaying={isPlaying}
          isMobile={isMobile}
          wasDraggedRef={wasDraggedRef}
          onSelect={onSelect}
          onPlayToggle={onPlayToggle}
        />
      </Canvas>
    </div>
  );
};
