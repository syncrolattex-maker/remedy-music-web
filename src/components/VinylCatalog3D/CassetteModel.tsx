import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { VinylAlbum } from './types';

interface CassetteCaseAndTapeProps {
  album: VinylAlbum;
  jCardMaterials: THREE.Material[];
  isPlaying: boolean;
  isMobile: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}

function createCassetteHeaderLabelTexture(
  album: VinylAlbum,
  coverImg?: HTMLImageElement | null
): THREE.CanvasTexture {
  const w = 640;
  const h = 136;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = album.accentColor || '#FFDE00';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Small square cover art thumbnail on the left of the cassette label
  let textStartX = 20;
  if (coverImg) {
    ctx.drawImage(coverImg, 14, 14, 108, 108);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 108, 108);
    textStartX = 140;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(textStartX, 14, w - textStartX - 14, 34);
  ctx.fillStyle = '#FFDE00';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(`${album.catalogNumber} · SIDE A`, textStartX + 10, 37);

  ctx.fillStyle = '#000000';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(album.title.toUpperCase().slice(0, 24), textStartX, 82);

  ctx.font = 'bold 18px monospace';
  ctx.fillText(album.artist.toUpperCase().slice(0, 30), textStartX, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const GLBCassetteMesh: React.FC<{ onClick: (e: ThreeEvent<MouseEvent>) => void }> = ({ onClick }) => {
  const { scene } = useGLTF('/models/cassette_tape.glb');

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxHoriz = Math.max(size.x, size.y, 0.001);
    const targetScale = 2.45 / maxHoriz;
    clone.scale.setScalar(targetScale);
    clone.position.set(
      -center.x * targetScale,
      -center.y * targetScale,
      -center.z * targetScale
    );

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    return clone;
  }, [scene]);

  return <primitive object={clonedScene} onClick={onClick} />;
};

useGLTF.preload('/models/cassette_tape.glb');

export const CassetteCaseAndTape: React.FC<CassetteCaseAndTapeProps> = ({
  album,
  jCardMaterials,
  isPlaying,
  isMobile,
  onClick,
}) => {
  const tapeGroupRef = useRef<THREE.Group>(null);
  const reelLeftRef = useRef<THREE.Group>(null);
  const reelRightRef = useRef<THREE.Group>(null);
  const reelLeftBackRef = useRef<THREE.Group>(null);
  const reelRightBackRef = useRef<THREE.Group>(null);

  const [labelTex, setLabelTex] = useState<THREE.Texture>(() =>
    createCassetteHeaderLabelTexture(album, null)
  );
  const [photoTapeTex, setPhotoTapeTex] = useState<THREE.Texture | null>(null);

  // Load album cover so the cassette's own sticker matches its J-card cover
  useEffect(() => {
    let cancelled = false;
    const fallbackTex = createCassetteHeaderLabelTexture(album, null);
    setLabelTex(fallbackTex);

    if (!album.coverUrl) {
      return () => fallbackTex.dispose();
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const tex = createCassetteHeaderLabelTexture(album, img);
      setLabelTex(tex);
      fallbackTex.dispose();
    };
    img.src = album.coverUrl;

    return () => {
      cancelled = true;
    };
  }, [album]);

  // Load real cassette shell photo (transparent reel holes + center window) when available
  useEffect(() => {
    let cancelled = false;
    setPhotoTapeTex(null);

    if (!album.recordImageUrl) return;

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    let loadedTex: THREE.Texture | null = null;
    loader.load(
      album.recordImageUrl,
      (tex) => {
        if (cancelled) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        loadedTex = tex;
        setPhotoTapeTex(tex);
      },
      undefined,
      () => {
        if (!cancelled) setPhotoTapeTex(null);
      }
    );

    return () => {
      cancelled = true;
      loadedTex?.dispose();
    };
  }, [album.recordImageUrl]);

  const acrylicMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.18,
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        depthWrite: false,
      }),
    []
  );

  const acrylicRibMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#e4e4e7',
        transparent: true,
        opacity: 0.32,
        roughness: 0.12,
        clearcoat: 1.0,
        depthWrite: false,
      }),
    []
  );

  useEffect(() => {
    return () => {
      acrylicMaterial.dispose();
      acrylicRibMaterial.dispose();
    };
  }, [acrylicMaterial, acrylicRibMaterial]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.05);
    const tape = tapeGroupRef.current;
    if (tape) {
      const slideTargetX = isPlaying ? (isMobile ? 1.15 : 1.52) : 0;
      tape.position.x = THREE.MathUtils.damp(tape.position.x, slideTargetX, 9, dt);
      tape.rotation.y = THREE.MathUtils.damp(tape.rotation.y, 0, 8, dt);
    }

    // Spin the cassette reel hubs inside the GLB holes when playing
    if (isPlaying) {
      const spinDelta = dt * 3.2;
      if (reelLeftRef.current) reelLeftRef.current.rotation.z -= spinDelta;
      if (reelRightRef.current) reelRightRef.current.rotation.z -= spinDelta;
      if (reelLeftBackRef.current) reelLeftBackRef.current.rotation.z += spinDelta;
      if (reelRightBackRef.current) reelRightBackRef.current.rotation.z += spinDelta;
    }
  });

  const reelHubPositions: Array<{ ref: React.RefObject<THREE.Group | null>; pos: [number, number, number] }> = photoTapeTex
    ? [
        { ref: reelLeftRef, pos: [-0.58, 0.082, 0.116] },
        { ref: reelRightRef, pos: [0.577, 0.082, 0.116] },
        { ref: reelLeftBackRef, pos: [-0.58, 0.082, -0.116] },
        { ref: reelRightBackRef, pos: [0.577, 0.082, -0.116] },
      ]
    : [
        { ref: reelLeftRef, pos: [-0.51, 0.055, 0.146] },
        { ref: reelRightRef, pos: [0.51, 0.055, 0.146] },
        { ref: reelLeftBackRef, pos: [-0.51, 0.055, -0.146] },
        { ref: reelRightBackRef, pos: [0.51, 0.055, -0.146] },
      ];

  return (
    <group>
      {/* 1. Printed J-Card Insert inside the Jewel Case */}
      <mesh material={jCardMaterials} castShadow receiveShadow onClick={onClick}>
        <boxGeometry args={[1.9, 2.98, 0.32]} />
      </mesh>

      {/* 2. Clear Acrylic Norelco Jewel Case Shell */}
      <mesh material={acrylicMaterial} onClick={onClick}>
        <boxGeometry args={[2.02, 3.12, 0.42]} />
      </mesh>
      <mesh position={[0.98, 0, 0]} material={acrylicRibMaterial}>
        <boxGeometry args={[0.07, 3.12, 0.43]} />
      </mesh>
      <mesh position={[0, 1.54, 0]} material={acrylicRibMaterial}>
        <boxGeometry args={[2.02, 0.05, 0.43]} />
      </mesh>
      <mesh position={[0, -1.54, 0]} material={acrylicRibMaterial}>
        <boxGeometry args={[2.02, 0.05, 0.43]} />
      </mesh>

      {/* 3. Real Cassette Tape (Photorealistic PNG Shell + 3D Core, or GLB Fallback) */}
      <group ref={tapeGroupRef} position={[0, 0, -0.02]}>
        <group rotation={[0, 0, photoTapeTex ? -Math.PI / 2 : Math.PI / 2]}>
          {photoTapeTex ? (
            <>
              {/* Recessed dark 3D cassette body core + magnetic tape */}
              <mesh castShadow receiveShadow onClick={onClick}>
                <boxGeometry args={[2.62, 1.64, 0.21]} />
                <meshStandardMaterial color="#141416" roughness={0.78} metalness={0.08} />
              </mesh>
              {/* Dark brown magnetic tape strip visible behind center window */}
              <mesh position={[0, 0.082, 0.107]} onClick={onClick}>
                <planeGeometry args={[1.1, 0.32]} />
                <meshStandardMaterial color="#1c110c" roughness={0.5} metalness={0.2} />
              </mesh>
              <mesh position={[0, 0.082, -0.107]} rotation={[0, Math.PI, 0]} onClick={onClick}>
                <planeGeometry args={[1.1, 0.32]} />
                <meshStandardMaterial color="#1c110c" roughness={0.5} metalness={0.2} />
              </mesh>

              {/* Front & back photorealistic cassette faces */}
              <mesh position={[0, 0, 0.121]} castShadow onClick={onClick}>
                <planeGeometry args={[2.72, 1.73]} />
                <meshStandardMaterial
                  map={photoTapeTex}
                  transparent
                  alphaTest={0.15}
                  roughness={0.42}
                  metalness={0.06}
                />
              </mesh>
              <mesh position={[0, 0, -0.121]} rotation={[0, Math.PI, 0]} castShadow onClick={onClick}>
                <planeGeometry args={[2.72, 1.73]} />
                <meshStandardMaterial
                  map={photoTapeTex}
                  transparent
                  alphaTest={0.15}
                  roughness={0.42}
                  metalness={0.06}
                />
              </mesh>
            </>
          ) : (
            <>
              <Suspense fallback={null}>
                <GLBCassetteMesh onClick={onClick} />
              </Suspense>

              {/* Matching Cassette Header Sticker (front & back, above reel window) */}
              <mesh position={[0, 0.37, 0.151]} onClick={onClick}>
                <planeGeometry args={[1.96, 0.38]} />
                <meshStandardMaterial
                  map={labelTex}
                  roughness={0.72}
                  polygonOffset
                  polygonOffsetFactor={-1}
                />
              </mesh>
              <mesh position={[0, 0.37, -0.151]} rotation={[0, Math.PI, 0]} onClick={onClick}>
                <planeGeometry args={[1.96, 0.38]} />
                <meshStandardMaterial
                  map={labelTex}
                  roughness={0.72}
                  polygonOffset
                  polygonOffsetFactor={-1}
                />
              </mesh>
            </>
          )}

          {/* Spinning 6-tooth Reel Hubs inside the cassette holes */}
          {reelHubPositions.map((hub, idx) => (
            <group key={idx} ref={hub.ref} position={hub.pos}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.105, 0.105, 0.014, 24]} />
                <meshStandardMaterial color="#18181b" roughness={0.6} />
              </mesh>
              {[0, 1, 2, 3, 4, 5].map((tooth) => {
                const ang = (tooth / 6) * Math.PI * 2;
                return (
                  <mesh
                    key={tooth}
                    position={[Math.cos(ang) * 0.082, Math.sin(ang) * 0.082, 0]}
                    rotation={[0, 0, ang]}
                  >
                    <boxGeometry args={[0.038, 0.018, 0.016]} />
                    <meshStandardMaterial color="#f4f4f5" roughness={0.35} />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};
