import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { VinylAlbum } from './types';
import { createRealisticVinylColorTexture, createVinylSurfaceMaps } from './vinylTextures';

interface VinylRecordGLBProps {
  album: VinylAlbum;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}

function createFullDiscPhotoTexture(
  album: VinylAlbum,
  discImg: HTMLImageElement
): THREE.CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070709';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.495, 0, Math.PI * 2);
  ctx.clip();

  const minSide = Math.min(discImg.width, discImg.height);
  // Trim the thin black square margin on full-disc photos so the vinyl rim aligns flush
  const inset =
    album.id === '45-4'
      ? minSide * 0.024
      : album.id === '45-5' || album.id === '45-2'
      ? minSide * 0.045
      : 0;
  const cropSize = minSide - inset * 2;
  const sx = (discImg.width - cropSize) / 2;
  const sy = (discImg.height - cropSize) / 2;

  ctx.drawImage(discImg, sx, sy, cropSize, cropSize, 0, 0, size, size);
  ctx.restore();

  // Crisp center spindle hole
  ctx.fillStyle = '#030304';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export const VinylRecordGLB: React.FC<VinylRecordGLBProps> = ({ album, onClick }) => {
  const [discTex, setDiscTex] = useState<THREE.Texture>(() =>
    createRealisticVinylColorTexture(album, null)
  );

  const surfaceMaps = useMemo(() => createVinylSurfaceMaps(), []);
  useEffect(() => {
    return () => {
      surfaceMaps.bumpMap.dispose();
      surfaceMaps.roughnessMap.dispose();
    };
  }, [surfaceMaps]);

  useEffect(() => {
    let cancelled = false;
    const initialTex = createRealisticVinylColorTexture(album, null);
    setDiscTex(initialTex);

    if (album.recordImageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const photoTex = createFullDiscPhotoTexture(album, img);
        setDiscTex(photoTex);
        initialTex.dispose();
      };
      img.src = album.recordImageUrl;
    } else if (album.coverUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        const labelTex = createRealisticVinylColorTexture(album, img);
        setDiscTex(labelTex);
        initialTex.dispose();
      };
      img.src = album.coverUrl;
    }

    return () => {
      cancelled = true;
    };
  }, [album]);

  const rimMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#08080a',
        roughness: 0.25,
        metalness: 0.2,
      }),
    []
  );

  const faceMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: discTex,
        bumpMap: surfaceMaps.bumpMap,
        bumpScale: 0.012,
        roughnessMap: surfaceMaps.roughnessMap,
        roughness: 0.36,
        metalness: 0.1,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
        iridescence: 0.16,
        iridescenceIOR: 1.35,
      }),
    [discTex, surfaceMaps]
  );

  useEffect(() => () => rimMaterial.dispose(), [rimMaterial]);
  useEffect(() => () => faceMaterial.dispose(), [faceMaterial]);

  return (
    <group onClick={onClick}>
      {/* Flat, centered 3D vinyl record using the full disc photograph */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        material={[rimMaterial, faceMaterial, faceMaterial]}
        castShadow
      >
        <cylinderGeometry args={[1.38, 1.38, 0.022, 64]} />
      </mesh>
      {/* Physical dark center spindle hole */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.042, 0.042, 0.026, 24]} />
        <meshStandardMaterial color="#020203" roughness={0.9} />
      </mesh>
    </group>
  );
};
