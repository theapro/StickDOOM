"use client";

import { useCallback, useEffect, useMemo, type RefObject } from "react";
import { useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import {
  applyPaperBend,
  createBackingTexture,
  createStickerGeometry,
  type BackingStyle,
  type StickerGeometry,
} from "./sticker-geometry";

/** Glossy laminate for stickers. Matte uncoated paper for posters. */
export type PrintFinish = "gloss" | "matte";

export interface SceneSticker {
  id: string;
  textureUrl: string;
  aspect: number;
  /** Corner radius as a fraction of the width. */
  radius: number;
  /** Print size relative to the other stickers in the scene. */
  scale: number;
  /** "liner" for stickers (branded release liner), "plain" for cards with an unprinted back. */
  backing: BackingStyle;
  /** Printed reverse. When set, the flip shows this image instead of the generated backing. */
  backTextureUrl?: string;
  finish?: PrintFinish;
}

type Shape = Pick<SceneSticker, "aspect" | "radius" | "backing">;

export interface SharedResources {
  geometry: StickerGeometry;
  backing: THREE.CanvasTexture;
}

/** Stickers with the same key share geometry and backing. */
export const shapeKey = (sticker: Shape) => `${sticker.aspect}|${sticker.radius}|${sticker.backing}`;

function createResources(key: string, maxAnisotropy: number): SharedResources {
  const [aspect, radius, backing] = key.split("|");
  return {
    geometry: createStickerGeometry(Number(aspect), Number(radius)),
    backing: createBackingTexture(Number(aspect), maxAnisotropy, backing as BackingStyle),
  };
}

/** Geometry and backing texture for one sticker shape; disposed with the scene. */
export function useSharedResources(sticker: Shape): SharedResources {
  const gl = useThree((state) => state.gl);
  const key = shapeKey(sticker);
  const resources = useMemo(() => createResources(key, gl.capabilities.getMaxAnisotropy()), [key, gl]);

  useEffect(
    () => () => {
      resources.geometry.dispose();
      resources.backing.dispose();
    },
    [resources],
  );
  return resources;
}

/** One set of shared resources per distinct sticker shape, for scenes mixing packs. Keyed by `shapeKey`. */
export function useResourcesByShape(stickers: SceneSticker[]): Map<string, SharedResources> {
  const gl = useThree((state) => state.gl);
  const key = [...new Set(stickers.map(shapeKey))].sort().join(",");
  const map = useMemo(
    () => new Map(key.split(",").map((shape) => [shape, createResources(shape, gl.capabilities.getMaxAnisotropy())] as const)),
    [key, gl],
  );

  useEffect(
    () => () => {
      for (const resources of map.values()) {
        resources.geometry.dispose();
        resources.backing.dispose();
      }
    },
    [map],
  );
  return map;
}

/** Loads a sticker print as an sRGB, anisotropic texture and frees it from the GPU on unmount. */
export function useStickerTexture(url: string) {
  const gl = useThree((state) => state.gl);
  const configure = useCallback(
    (loaded: THREE.Texture | THREE.Texture[]) => {
      for (const tex of Array.isArray(loaded) ? loaded : [loaded]) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      }
    },
    [gl],
  );
  const texture = useTexture(url, configure);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Printed reverse of a poster: the real back artwork, bent with the same paper flex as the face. */
function PrintedBack({
  url,
  geometry,
  meshRef,
  visible,
  matte,
  onBeforeCompile,
}: {
  url: string;
  geometry: StickerGeometry["back"];
  meshRef?: RefObject<THREE.Mesh | null>;
  visible: boolean;
  matte: boolean;
  onBeforeCompile: (shader: THREE.WebGLProgramParametersWithUniforms) => void;
}) {
  const texture = useStickerTexture(url);
  return (
    <mesh ref={meshRef} geometry={geometry} visible={visible}>
      <meshStandardMaterial
        map={texture}
        roughness={matte ? 0.94 : 0.72}
        envMapIntensity={matte ? 0.12 : 1}
        onBeforeCompile={onBeforeCompile}
      />
    </mesh>
  );
}

/** The physical print: laminated stickers, or matte uncoated paper for posters. */
export function StickerBody({
  texture,
  shared,
  bendRef,
  frontMaterialRef,
  backMeshRef,
  edgeMeshRef,
  initialOpacity = 1,
  backTextureUrl,
  finish = "gloss",
}: {
  texture: THREE.Texture;
  shared: SharedResources;
  bendRef: RefObject<THREE.IUniform<number>>;
  frontMaterialRef?: RefObject<THREE.MeshPhysicalMaterial | null>;
  backMeshRef?: RefObject<THREE.Mesh | null>;
  edgeMeshRef?: RefObject<THREE.Mesh | null>;
  initialOpacity?: number;
  backTextureUrl?: string;
  finish?: PrintFinish;
}) {
  const onBeforeCompile = useCallback(
    (shader: THREE.WebGLProgramParametersWithUniforms) => applyPaperBend(shader, bendRef.current),
    [bendRef],
  );
  const solid = initialOpacity === 1;
  const matte = finish === "matte";

  return (
    <>
      <mesh geometry={shared.geometry.front} castShadow receiveShadow>
        {/* Stickers: matte ink under a glossy laminate, so the clearcoat only glints when tilted.
            Posters: uncoated 300gsm paper, diffuse with a soft fibre sheen and no laminate. */}
        <meshPhysicalMaterial
          ref={frontMaterialRef}
          map={texture}
          roughness={matte ? 0.94 : 0.6}
          metalness={0}
          specularIntensity={matte ? 0.04 : 0}
          clearcoat={matte ? 0 : 1}
          clearcoatRoughness={matte ? 1 : 0.08}
          sheen={matte ? 0.4 : 0}
          sheenRoughness={matte ? 0.8 : 1}
          sheenColor={matte ? "#f3f0e8" : "#000000"}
          envMapIntensity={matte ? 0.12 : 1}
          transparent
          opacity={initialOpacity}
          onBeforeCompile={onBeforeCompile}
        />
      </mesh>
      {backTextureUrl ? (
        <PrintedBack
          url={backTextureUrl}
          geometry={shared.geometry.back}
          meshRef={backMeshRef}
          visible={solid}
          matte={matte}
          onBeforeCompile={onBeforeCompile}
        />
      ) : (
        <mesh ref={backMeshRef} geometry={shared.geometry.back} visible={solid}>
          <meshStandardMaterial
            map={shared.backing}
            roughness={matte ? 0.94 : 0.85}
            envMapIntensity={matte ? 0.12 : 1}
            onBeforeCompile={onBeforeCompile}
          />
        </mesh>
      )}
      <mesh ref={edgeMeshRef} geometry={shared.geometry.edge} visible={solid}>
        <meshStandardMaterial
          color={matte ? "#eceae4" : "#f3f2ee"}
          roughness={matte ? 0.92 : 0.55}
          envMapIntensity={matte ? 0.1 : 1}
          onBeforeCompile={onBeforeCompile}
        />
      </mesh>
    </>
  );
}
