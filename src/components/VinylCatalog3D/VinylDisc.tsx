import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Pause, Play } from 'lucide-react';
import { VinylAlbum } from './types';
import { CassetteCaseAndTape } from './CassetteModel';
import { VinylRecordGLB } from './VinylRecordGLB';
import {
  createBackCoverTexture,
  createRealisticFrontTexture,
  createSleeveCardboardMaps,
  createSleeveOpeningEdgeTexture,
  createSpineTexture,
  extractDominantColor,
} from './vinylTextures';

interface VinylDiscProps {
  album: VinylAlbum;
  index: number;
  focusRef: React.MutableRefObject<number>;
  spreadRef: React.MutableRefObject<number>;
  selectedId: string | null;
  isPlaying: boolean;
  isMobile: boolean;
  wasDraggedRef: React.MutableRefObject<boolean>;
  onSelect: (album: VinylAlbum) => void;
  onPlayToggle: (album: VinylAlbum) => void;
}

export const VinylDisc: React.FC<VinylDiscProps> = ({
  album,
  index,
  focusRef,
  spreadRef,
  selectedId,
  isPlaying,
  isMobile,
  wasDraggedRef,
  onSelect,
  onPlayToggle,
}) => {
  const isCassette = album.format === 'cassette';
  const groupRef = useRef<THREE.Group>(null);
  const mediaGroupRef = useRef<THREE.Group>(null);

  const { camera } = useThree();
  const [hovered, setHovered] = useState(false);
  const [showPlayButton, setShowPlayButton] = useState(false);
  const [dominantColor, setDominantColor] = useState<string>(album.accentColor || '#FFDE00');

  const [frontTexture, setFrontTexture] = useState<THREE.Texture>(() =>
    createRealisticFrontTexture(album, null)
  );

  // Shared surface maps
  const cardboardMaps = useMemo(() => createSleeveCardboardMaps(), []);
  const sleeveOpenEdgeTex = useMemo(() => createSleeveOpeningEdgeTexture(), []);

  useEffect(() => {
    return () => {
      cardboardMaps.bumpMap.dispose();
      cardboardMaps.roughnessMap.dispose();
      sleeveOpenEdgeTex.dispose();
    };
  }, [cardboardMaps, sleeveOpenEdgeTex]);

  // Load real cover texture
  useEffect(() => {
    let cancelled = false;
    const fallbackTex = createRealisticFrontTexture(album, null);

    if (!album.coverUrl) {
      setFrontTexture(fallbackTex);
      setDominantColor(album.accentColor || '#FFDE00');
      return () => {
        fallbackTex.dispose();
      };
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const tex = createRealisticFrontTexture(album, img);
      setFrontTexture(tex);
      setDominantColor(extractDominantColor(img, album.accentColor || '#FFDE00'));
      fallbackTex.dispose();
    };
    img.onerror = () => {
      if (cancelled) return;
      setFrontTexture(fallbackTex);
      setDominantColor(album.accentColor || '#FFDE00');
    };
    img.src = album.coverUrl;

    return () => {
      cancelled = true;
    };
  }, [album]);

  const spineTexture = useMemo(
    () => createSpineTexture(album, dominantColor, isCassette),
    [album, dominantColor, isCassette]
  );
  const backTexture = useMemo(
    () => createBackCoverTexture(album, isCassette),
    [album, isCassette]
  );

  useEffect(() => () => spineTexture.dispose(), [spineTexture]);
  useEffect(() => () => backTexture.dispose(), [backTexture]);

  // Sleeve / J-card materials
  const sleeveMaterials = useMemo(() => {
    if (isCassette) {
      const insertEdge = new THREE.MeshStandardMaterial({
        color: '#18181b',
        roughness: 0.8,
      });
      const spineMat = new THREE.MeshStandardMaterial({
        map: spineTexture,
        roughness: 0.72,
      });
      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTexture,
        roughness: 0.72,
      });
      const backMat = new THREE.MeshStandardMaterial({
        map: backTexture,
        roughness: 0.75,
      });
      return [insertEdge, spineMat, insertEdge, insertEdge, frontMat, backMat];
    }

    const openEdgeMat = new THREE.MeshStandardMaterial({
      map: sleeveOpenEdgeTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const closedEdgeMat = new THREE.MeshStandardMaterial({
      color: '#1b1b1e',
      roughness: 0.85,
      metalness: 0.02,
    });
    const spineMat = new THREE.MeshPhysicalMaterial({
      map: spineTexture,
      bumpMap: cardboardMaps.bumpMap,
      bumpScale: 0.006,
      roughness: 0.72,
      sheen: 0.2,
    });
    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontTexture,
      bumpMap: cardboardMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: cardboardMaps.roughnessMap,
      roughness: 0.72,
      metalness: 0.02,
      sheen: 0.25,
      sheenRoughness: 0.65,
    });
    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTexture,
      bumpMap: cardboardMaps.bumpMap,
      bumpScale: 0.008,
      roughnessMap: cardboardMaps.roughnessMap,
      roughness: 0.75,
    });
    return [openEdgeMat, spineMat, closedEdgeMat, closedEdgeMat, frontMat, backMat];
  }, [isCassette, spineTexture, frontTexture, backTexture, sleeveOpenEdgeTex, cardboardMaps]);

  useEffect(() => {
    return () => {
      sleeveMaterials.forEach((m) => m.dispose());
    };
  }, [sleeveMaterials]);

  const projVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const focus = focusRef.current;
    const spread = THREE.MathUtils.clamp(spreadRef.current, 0, 1);
    const rel = index - focus;
    const absRel = Math.abs(rel);

    const isSelected = selectedId === album.id;
    const hasSelection = selectedId !== null;

    if (isSelected !== showPlayButton) {
      setShowPlayButton(isSelected);
    }

    let targetX = 0;
    let targetY = 0;
    let targetZ = 0;
    let targetRotX = 0;
    let targetRotY = Math.PI / 2;
    let targetRotZ = 0;

    let targetScale = 1;

    if (isSelected) {
      const perspCam = camera as THREE.PerspectiveCamera;
      const selectedZ = isMobile ? 3.1 : 2.9;
      const dist = Math.max(1, perspCam.position.z - selectedZ);
      const vFovRad = THREE.MathUtils.degToRad(perspCam.fov || 42);
      const visibleHeight = 2 * Math.tan(vFovRad / 2) * dist;
      const visibleWidth = visibleHeight * (perspCam.aspect || 1);

      if (isMobile) {
        const itemW = isPlaying ? (isCassette ? 3.7 : 4.25) : isCassette ? 2.1 : 3.05;
        const itemH = isCassette ? 3.15 : 3.05;
        const maxW = visibleWidth * (isPlaying ? 0.9 : 0.82);
        const maxH = visibleHeight * 0.84;
        targetScale = THREE.MathUtils.clamp(Math.min(maxW / itemW, maxH / itemH), 0.72, 1.25);
      }

      const ndcX = isMobile ? (isPlaying ? -0.16 : 0) : -0.44;
      const ndcY = isMobile ? 0.0 : 0.02;

      projVec.set(
        perspCam.position.x + ndcX * (visibleWidth * 0.5),
        (isMobile ? 0.12 : 0.45) + ndcY * (visibleHeight * 0.5),
        selectedZ
      );

      targetX = projVec.x;
      targetY = projVec.y;
      targetZ = projVec.z;
      targetRotY = 0;
      targetRotX = 0;
      targetRotZ = 0;
    } else {
      const shelfSpacing = isCassette
        ? isMobile
          ? 0.42
          : 0.52
        : isMobile
        ? 0.22
        : 0.28;
      const crateSpacing = isMobile ? 1.12 : 1.55;

      const shelfX = rel * shelfSpacing;
      const shelfZ = -Math.min(1.6, absRel * absRel * 0.018);
      const shelfY = 0;
      const shelfRotY = Math.PI / 2 + THREE.MathUtils.clamp(rel * 0.018, -0.18, 0.18);

      const centerWeight = Math.max(0, 1 - absRel);
      const sideSign = rel >= 0 ? -1 : 1;
      const crateAngleDeg = THREE.MathUtils.lerp(58, 18, centerWeight);
      const crateRotY =
        absRel < 0.05
          ? THREE.MathUtils.degToRad(18)
          : sideSign * THREE.MathUtils.degToRad(crateAngleDeg);

      const crateX = rel * crateSpacing;
      const crateY = centerWeight * 0.35 + (hovered ? 0.12 : 0);
      const crateZ = centerWeight * 1.15 - Math.min(2.2, absRel * 0.18);

      targetX = THREE.MathUtils.lerp(shelfX, crateX, spread);
      targetY = THREE.MathUtils.lerp(shelfY + (hovered ? 0.14 : 0), crateY, spread);
      targetZ = THREE.MathUtils.lerp(shelfZ, crateZ, spread);
      targetRotY = THREE.MathUtils.lerp(shelfRotY, crateRotY, spread);

      if (hasSelection) {
        targetZ -= 3.5;
        targetY -= 0.35;
      }
    }

    const dampLambda = isSelected ? 9 : 8;
    const nextScale = THREE.MathUtils.damp(group.scale.x, targetScale, dampLambda, dt);
    group.scale.setScalar(nextScale);
    group.position.x = THREE.MathUtils.damp(group.position.x, targetX, dampLambda, dt);
    group.position.y = THREE.MathUtils.damp(group.position.y, targetY, dampLambda, dt);
    group.position.z = THREE.MathUtils.damp(group.position.z, targetZ, dampLambda, dt);
    group.rotation.x = THREE.MathUtils.damp(group.rotation.x, targetRotX, dampLambda, dt);
    group.rotation.y = THREE.MathUtils.damp(group.rotation.y, targetRotY, dampLambda, dt);
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, targetRotZ, dampLambda, dt);

    // Inner vinyl stays strictly inside until selected frontally AND Play is pressed
    if (!isCassette) {
      const media = mediaGroupRef.current;
      if (media) {
        const activePlay = isPlaying && isSelected;
        const slideTargetX = activePlay ? (isMobile ? 1.15 : 1.48) : 0;
        media.position.x = THREE.MathUtils.damp(media.position.x, slideTargetX, 9, dt);
        if (activePlay) {
          media.rotation.z -= dt * 1.8;
        }
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (wasDraggedRef.current) return;
    onSelect(album);
  };

  const playBtnPos: [number, number, number] = isCassette ? [0.68, -1.12, 0.25] : [1.05, -1.05, 0.12];

  return (
    <group
      ref={groupRef}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {isCassette ? (
        <CassetteCaseAndTape
          album={album}
          jCardMaterials={sleeveMaterials}
          isPlaying={isPlaying}
          isMobile={isMobile}
          onClick={handleClick}
        />
      ) : (
        <>
          {/* 1. Cardboard Vinyl Sleeve */}
          <mesh
            material={sleeveMaterials}
            castShadow
            receiveShadow
            onClick={handleClick}
          >
            <boxGeometry args={[3, 3, 0.1]} />
          </mesh>

          {/* 2. Real 3D Vinyl Record GLB (7" or 12", closed until Play is pressed) */}
          <group ref={mediaGroupRef} position={[0, 0, -0.022]}>
            <VinylRecordGLB album={album} onClick={handleClick} />
          </group>
        </>
      )}

      {/* 3. Frontal Play/Pause Button (desktop only; mobile uses DetailPanel player) */}
      {showPlayButton && !isMobile && (
        <Html position={playBtnPos} center distanceFactor={8}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlayToggle(album);
            }}
            aria-label={isPlaying ? `Pausar ${album.title}` : `Reproducir ${album.title}`}
            className="p-3 bg-[#FF0055] text-white border-2 border-black rounded-full hover:bg-black active:translate-y-0.5 transition-transform shadow-[3px_3px_0px_0px_#000] cursor-pointer flex items-center justify-center"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
          </button>
        </Html>
      )}
    </group>
  );
};
