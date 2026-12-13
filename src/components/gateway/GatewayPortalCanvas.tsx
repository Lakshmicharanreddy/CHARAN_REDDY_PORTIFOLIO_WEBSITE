import { useEffect, useRef } from "react";
import * as THREE from "three";
import { AssetLoader } from "../../engine/AssetLoader";

interface GatewayPortalCanvasProps {
  portalFocused: boolean;
  reducedMotion: boolean;
  pointerNdc: { x: number; y: number };
}

const MONUMENT_X = 2.4;
const MONUMENT_Z = -12.6;
const TRAVELER_X = 1.05;
const TRAVELER_Z = -1.6;

/**
 * Wind-sculpted desert terrain height function.
 * Creates natural dune ridges while forming a gently compacted ceremonial plateau around the monument.
 */
function getDuneHeight(x: number, z: number): number {
  const windward = Math.sin(x * 0.065 + z * 0.04) * 1.25;
  const cross = Math.cos(z * 0.055 - x * 0.038) * 0.78;
  const ridge = Math.sin(x * 0.16 - z * 0.11) * 0.32;

  const distToMonument = Math.hypot((x - MONUMENT_X) * 0.68, z + 11.4);
  const plateauMask = 1 - THREE.MathUtils.smoothstep(distToMonument, 5.0, 14.5);

  const foregroundValley =
    (1 - THREE.MathUtils.smoothstep(Math.abs(x - 1.0), 2.5, 11.0)) *
    (1 - THREE.MathUtils.smoothstep(z, -4.0, 9.0)) *
    0.52;

  const raw = (windward + cross + ridge) * (1 - plateauMask * 0.92);
  return raw - 1.45 + plateauMask * 0.45 - foregroundValley;
}

function createBeveledBlockGeometry(
  w: number,
  h: number,
  d: number,
  bevel = 0.055
): THREE.ExtrudeGeometry {
  const hw = Math.max(0.04, w * 0.5 - bevel);
  const hh = Math.max(0.04, h * 0.5 - bevel);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, d - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.center();
  return geo;
}

function createPortalFrameGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  chamferOuter: number,
  chamferInner: number,
  depth: number,
  bevel = 0.035
): THREE.ExtrudeGeometry {
  const oHw = outerW * 0.5;
  const oHh = outerH * 0.5;
  const cO = Math.min(chamferOuter, oHw * 0.6, oHh * 0.35);

  const shape = new THREE.Shape();
  shape.moveTo(-oHw + cO * 0.35, -oHh);
  shape.lineTo(oHw - cO * 0.35, -oHh);
  shape.lineTo(oHw, -oHh + cO * 0.35);
  shape.lineTo(oHw, oHh - cO);
  shape.lineTo(oHw - cO, oHh);
  shape.lineTo(-oHw + cO, oHh);
  shape.lineTo(-oHw, oHh - cO);
  shape.lineTo(-oHw, -oHh + cO * 0.35);
  shape.closePath();

  const iHw = innerW * 0.5;
  const iHh = innerH * 0.5;
  const cI = Math.min(chamferInner, iHw * 0.6, iHh * 0.35);

  const hole = new THREE.Path();
  hole.moveTo(-iHw + cI * 0.35, -iHh);
  hole.lineTo(-iHw, -iHh + cI * 0.35);
  hole.lineTo(-iHw, iHh - cI);
  hole.lineTo(-iHw + cI, iHh);
  hole.lineTo(iHw - cI, iHh);
  hole.lineTo(iHw, iHh - cI);
  hole.lineTo(iHw, -iHh + cI * 0.35);
  hole.lineTo(iHw - cI * 0.35, -iHh);
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.06, depth - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.center();
  return geo;
}

function loadPbrMap(
  loader: THREE.TextureLoader,
  url: string,
  repeat: [number, number],
  isColor = false
): THREE.Texture {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function getResponsiveCameraConfig(aspect: number) {
  if (aspect < 0.85) {
    // Portrait / mobile: frame monument + traveler cleanly in the upper half above the CTA stack
    return {
      fov: 48,
      pos: new THREE.Vector3(0.45, 2.95, 19.2),
      target: new THREE.Vector3(1.55, -2.15, -12.4),
    };
  }
  // Desktop / tablet: frame monument & traveler slightly right-of-center to leave calm left-editorial space
  return {
    fov: 42,
    pos: new THREE.Vector3(-1.75, 1.72, 10.4),
    target: new THREE.Vector3(0.75, 4.35, -12.4),
  };
}

/**
 * Production Gateway 3D Canvas at `/`.
 * Hosts the approved Stage D3 Stepped Sanctuary Threshold, 3-layer Intelligence Expanse,
 * and custom Draco-compressed traveler_final.glb.
 */
export function GatewayPortalCanvas({
  portalFocused,
  reducedMotion,
  pointerNdc,
}: GatewayPortalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const portalFocusedRef = useRef(portalFocused);
  const reducedMotionRef = useRef(reducedMotion);
  const pointerNdcRef = useRef(pointerNdc);
  const wakeRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    portalFocusedRef.current = portalFocused;
    wakeRenderRef.current?.();
  }, [portalFocused]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    wakeRenderRef.current?.();
  }, [reducedMotion]);

  useEffect(() => {
    pointerNdcRef.current = pointerNdc;
    wakeRenderRef.current?.();
  }, [pointerNdc]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2("#2c2934", 0.0086);

    const initialAspect = window.innerWidth / Math.max(window.innerHeight, 1);
    const initialCam = getResponsiveCameraConfig(initialAspect);
    const camera = new THREE.PerspectiveCamera(initialCam.fov, initialAspect, 0.1, 260);
    camera.position.copy(initialCam.pos);
    camera.lookAt(initialCam.target);

    // 1. Atmospheric twilight desert sky dome
    const skyGeo = track(new THREE.SphereGeometry(165, 32, 24));
    const skyMat = track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenith: { value: new THREE.Color("#0c1324") },
          uMidSky: { value: new THREE.Color("#2f384f") },
          uHorizon: { value: new THREE.Color("#b37850") },
          uSunGlow: { value: new THREE.Color("#f0ad70") },
          uSunDir: { value: new THREE.Vector3(-0.62, 0.16, -0.45).normalize() },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uZenith;
          uniform vec3 uMidSky;
          uniform vec3 uHorizon;
          uniform vec3 uSunGlow;
          uniform vec3 uSunDir;
          varying vec3 vWorldPos;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
            float horizonBand = smoothstep(0.46, 0.62, h);
            float zenithBand = smoothstep(0.58, 0.92, h);
            vec3 col = mix(uHorizon, uMidSky, horizonBand);
            col = mix(col, uZenith, zenithBand);
            float sunAmt = max(dot(dir, uSunDir), 0.0);
            col += uSunGlow * pow(sunAmt, 9.0) * 0.38;
            col += uSunGlow * pow(sunAmt, 48.0) * 0.25;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    // 2. Approved 1K CC0 PBR textures
    const texLoader = new THREE.TextureLoader();

    const sandColor = track(
      loadPbrMap(texLoader, "/textures/threshold/ground097/Ground097_1K-JPG_Color.jpg", [34, 30], true)
    );
    const sandNormal = track(
      loadPbrMap(texLoader, "/textures/threshold/ground097/Ground097_1K-JPG_NormalGL.jpg", [34, 30])
    );
    const sandRough = track(
      loadPbrMap(texLoader, "/textures/threshold/ground097/Ground097_1K-JPG_Roughness.jpg", [34, 30])
    );
    const sandAo = track(
      loadPbrMap(texLoader, "/textures/threshold/ground097/Ground097_1K-JPG_AmbientOcclusion.jpg", [34, 30])
    );
    const sandMat = track(
      new THREE.MeshStandardMaterial({
        map: sandColor,
        normalMap: sandNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: sandRough,
        roughness: 0.91,
        metalness: 0.02,
        aoMap: sandAo,
        aoMapIntensity: 0.5,
        color: new THREE.Color("#dfb98e"),
      })
    );

    const stoneColor = track(
      loadPbrMap(texLoader, "/textures/threshold/dark_rock_02/dark_rock_02_diffuse_1k.jpg", [0.42, 0.42], true)
    );
    const stoneNormal = track(
      loadPbrMap(texLoader, "/textures/threshold/dark_rock_02/dark_rock_02_nor_gl_1k.jpg", [0.42, 0.42])
    );
    const stoneRough = track(
      loadPbrMap(texLoader, "/textures/threshold/dark_rock_02/dark_rock_02_rough_1k.jpg", [0.42, 0.42])
    );
    const stoneMat = track(
      new THREE.MeshStandardMaterial({
        map: stoneColor,
        normalMap: stoneNormal,
        normalScale: new THREE.Vector2(1.45, 1.45),
        roughnessMap: stoneRough,
        roughness: 0.82,
        metalness: 0.06,
        color: new THREE.Color("#cfc2b5"),
      })
    );

    const dressedStoneMat = track(
      new THREE.MeshStandardMaterial({
        map: stoneColor,
        normalMap: stoneNormal,
        normalScale: new THREE.Vector2(1.0, 1.0),
        roughnessMap: stoneRough,
        roughness: 0.72,
        metalness: 0.14,
        color: new THREE.Color("#9e948c"),
      })
    );

    const bronzeColor = track(
      loadPbrMap(texLoader, "/textures/threshold/metal017/Metal017_1K-JPG_Color.jpg", [0.6, 0.6], true)
    );
    const bronzeNormal = track(
      loadPbrMap(texLoader, "/textures/threshold/metal017/Metal017_1K-JPG_NormalGL.jpg", [0.6, 0.6])
    );
    const bronzeRough = track(
      loadPbrMap(texLoader, "/textures/threshold/metal017/Metal017_1K-JPG_Roughness.jpg", [0.6, 0.6])
    );
    const bronzeMetal = track(
      loadPbrMap(texLoader, "/textures/threshold/metal017/Metal017_1K-JPG_Metalness.jpg", [0.6, 0.6])
    );
    const agedBronzeMat = track(
      new THREE.MeshStandardMaterial({
        map: bronzeColor,
        normalMap: bronzeNormal,
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughnessMap: bronzeRough,
        roughness: 0.5,
        metalnessMap: bronzeMetal,
        metalness: 0.88,
        color: new THREE.Color("#d4a16a"),
      })
    );

    const warmBronzeColor = track(
      loadPbrMap(texLoader, "/textures/threshold/metal008/Metal008_1K-JPG_Color.jpg", [1.0, 1.0], true)
    );
    const warmBronzeNormal = track(
      loadPbrMap(texLoader, "/textures/threshold/metal008/Metal008_1K-JPG_NormalGL.jpg", [1.0, 1.0])
    );
    const warmBronzeRough = track(
      loadPbrMap(texLoader, "/textures/threshold/metal008/Metal008_1K-JPG_Roughness.jpg", [1.0, 1.0])
    );
    const warmBronzeMetal = track(
      loadPbrMap(texLoader, "/textures/threshold/metal008/Metal008_1K-JPG_Metalness.jpg", [1.0, 1.0])
    );
    const warmBronzeMat = track(
      new THREE.MeshStandardMaterial({
        map: warmBronzeColor,
        normalMap: warmBronzeNormal,
        roughnessMap: warmBronzeRough,
        roughness: 0.36,
        metalnessMap: warmBronzeMetal,
        metalness: 0.92,
        color: new THREE.Color("#e3b075"),
      })
    );

    const darkMetalColor = track(
      loadPbrMap(texLoader, "/textures/threshold/metal046a/Metal046A_1K-JPG_Color.jpg", [0.8, 0.8], true)
    );
    const darkMetalNormal = track(
      loadPbrMap(texLoader, "/textures/threshold/metal046a/Metal046A_1K-JPG_NormalGL.jpg", [0.8, 0.8])
    );
    const darkMetalRough = track(
      loadPbrMap(texLoader, "/textures/threshold/metal046a/Metal046A_1K-JPG_Roughness.jpg", [0.8, 0.8])
    );
    const darkMetalness = track(
      loadPbrMap(texLoader, "/textures/threshold/metal046a/Metal046A_1K-JPG_Metalness.jpg", [0.8, 0.8])
    );
    const darkTitaniumMat = track(
      new THREE.MeshStandardMaterial({
        map: darkMetalColor,
        normalMap: darkMetalNormal,
        roughnessMap: darkMetalRough,
        roughness: 0.34,
        metalnessMap: darkMetalness,
        metalness: 0.88,
        color: new THREE.Color("#5b6678"),
      })
    );

    // 3. Desert Dune Terrain
    const duneGeo = track(new THREE.PlaneGeometry(165, 135, 190, 160));
    duneGeo.rotateX(-Math.PI / 2);
    const posAttr = duneGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i) - 18;
      posAttr.setZ(i, vz);
      posAttr.setY(i, getDuneHeight(vx, vz));
    }
    duneGeo.setAttribute("uv2", duneGeo.attributes.uv.clone());
    duneGeo.computeVertexNormals();
    const duneMesh = new THREE.Mesh(duneGeo, sandMat);
    duneMesh.receiveShadow = true;
    scene.add(duneMesh);

    const createDistantRange = (
      zCenter: number,
      width: number,
      depth: number,
      baseHeight: number,
      seed: number,
      colorHex: string
    ) => {
      const geo = track(new THREE.PlaneGeometry(width, depth, 110, 18));
      geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        const zLocal = p.getZ(i);
        const zFactor = 1 - Math.abs(zLocal) / (depth * 0.5);
        const mesa =
          Math.sin(x * 0.045 + seed) * 2.6 +
          Math.cos(x * 0.11 - seed * 1.4) * 1.45 +
          Math.sin(x * 0.24 + zLocal * 0.08) * 0.65;
        const plateau = Math.tanh(mesa * 0.55) * 3.6;
        p.setZ(i, zLocal + zCenter);
        p.setY(i, -2.4 + Math.max(0, baseHeight + plateau) * Math.max(0.15, zFactor));
      }
      geo.computeVertexNormals();
      const mat = track(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          roughness: 0.96,
          metalness: 0.02,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      scene.add(mesh);
    };

    createDistantRange(-58, 220, 26, 4.6, 0.7, "#4d4247");
    createDistantRange(-92, 260, 32, 8.4, 2.3, "#323443");

    // 4. Stepped Sanctuary Threshold Monument
    const monument = new THREE.Group();
    const baseGroundY = getDuneHeight(MONUMENT_X, MONUMENT_Z);
    monument.position.set(MONUMENT_X, baseGroundY, MONUMENT_Z);
    scene.add(monument);

    const addBlock = (
      mat: THREE.Material,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      rotZ = 0,
      rotY = 0,
      bevel = 0.055
    ) => {
      const geo = track(createBeveledBlockGeometry(w, h, d, bevel));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.set(0, rotY, rotZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      monument.add(mesh);
      return mesh;
    };

    // Broad Ceremonial Podium & Stepped Causeway Runner
    addBlock(stoneMat, 18.8, 0.48, 9.6, 0, 0.22, 0.85, 0, 0, 0.055);
    addBlock(stoneMat, 15.6, 0.42, 7.8, 0, 0.64, 0.55, 0, 0, 0.05);
    addBlock(stoneMat, 12.6, 0.38, 6.2, 0, 1.02, 0.25, 0, 0, 0.045);

    addBlock(dressedStoneMat, 4.8, 0.14, 3.6, 0, 0.52, 4.95, 0, 0, 0.025);
    addBlock(dressedStoneMat, 4.4, 0.14, 2.5, 0, 0.90, 3.65, 0, 0, 0.025);
    addBlock(agedBronzeMat, 3.8, 0.10, 3.4, 0, 1.24, 1.25, 0, 0, 0.018);
    addBlock(warmBronzeMat, 0.12, 0.06, 4.4, -1.65, 1.26, 1.85, 0, 0, 0.012);
    addBlock(warmBronzeMat, 0.12, 0.06, 4.4, 1.65, 1.26, 1.85, 0, 0, 0.012);

    for (const side of [-1, 1]) {
      addBlock(stoneMat, 2.2, 5.2, 3.4, side * 6.85, 3.55, -0.55, side * -0.14, side * 0.1, 0.065);
      addBlock(dressedStoneMat, 0.9, 5.6, 2.4, side * 5.65, 3.9, 0.25, side * -0.09, side * 0.06, 0.045);

      const xPylon = side * 4.25;
      addBlock(stoneMat, 3.1, 3.2, 4.2, xPylon, 2.75, 0.1, side * 0.06, 0, 0.07);
      addBlock(stoneMat, 2.85, 3.3, 3.9, xPylon - side * 0.22, 6.15, -0.05, side * 0.06, 0, 0.07);
      addBlock(stoneMat, 2.55, 2.9, 3.6, xPylon - side * 0.44, 9.35, -0.2, side * 0.06, 0, 0.065);

      addBlock(agedBronzeMat, 0.18, 8.6, 0.36, side * 2.98, 5.65, 1.45, side * 0.035, 0, 0.018);
      addBlock(agedBronzeMat, 2.95, 0.14, 0.28, xPylon - side * 0.1, 4.42, 1.98, 0, 0, 0.015);
      addBlock(agedBronzeMat, 2.65, 0.14, 0.28, xPylon - side * 0.32, 7.82, 1.78, 0, 0, 0.015);

      addBlock(dressedStoneMat, 1.15, 9.2, 3.1, side * 2.45, 5.75, -0.25, side * 0.015, 0, 0.05);
    }

    for (const side of [-1, 1]) {
      addBlock(stoneMat, 3.9, 1.35, 3.8, side * 3.05, 11.35, -0.1, 0, 0, 0.065);
      addBlock(stoneMat, 2.8, 0.85, 3.1, side * 2.65, 12.48, -0.22, 0, 0, 0.055);
    }
    addBlock(dressedStoneMat, 5.4, 1.15, 2.4, 0, 11.2, -1.35, 0, 0, 0.05);
    addBlock(darkTitaniumMat, 5.8, 0.42, 2.9, 0, 10.38, -0.15, 0, 0, 0.03);
    addBlock(warmBronzeMat, 5.2, 0.16, 0.34, 0, 10.38, 1.28, 0, 0, 0.015);

    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 11.75, 1.35);
    monument.add(crownGroup);

    const outerSocket = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.32, 0.12, 14, 56)),
      darkTitaniumMat
    );
    outerSocket.castShadow = true;
    crownGroup.add(outerSocket);

    const innerBronzeArc = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.02, 0.09, 16, 56)),
      warmBronzeMat
    );
    innerBronzeArc.position.z = 0.08;
    innerBronzeArc.castShadow = true;
    crownGroup.add(innerBronzeArc);

    const precisionCoreRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.68, 0.045, 12, 48)),
      agedBronzeMat
    );
    precisionCoreRing.position.z = 0.12;
    crownGroup.add(precisionCoreRing);

    for (const ang of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
      const bracket = new THREE.Mesh(
        track(createBeveledBlockGeometry(0.16, 0.56, 0.22, 0.018)),
        agedBronzeMat
      );
      bracket.position.set(Math.cos(ang) * 1.18, Math.sin(ang) * 1.18, 0.04);
      bracket.rotation.z = ang + Math.PI / 2;
      crownGroup.add(bracket);
    }

    // Walkable 3D Sanctuary Passage
    const outerCollar = new THREE.Mesh(
      track(createPortalFrameGeometry(4.5, 9.4, 3.68, 8.68, 0.72, 0.62, 1.35, 0.045)),
      darkTitaniumMat
    );
    outerCollar.position.set(0, 5.65, -0.35);
    outerCollar.castShadow = true;
    outerCollar.receiveShadow = true;
    monument.add(outerCollar);

    const outerBronzeTrim = new THREE.Mesh(
      track(createPortalFrameGeometry(3.82, 8.82, 3.58, 8.58, 0.64, 0.60, 0.28, 0.02)),
      warmBronzeMat
    );
    outerBronzeTrim.position.set(0, 5.65, 0.26);
    monument.add(outerBronzeTrim);

    addBlock(dressedStoneMat, 3.8, 0.24, 10.2, 0, 1.18, -4.4, 0, 0, 0.02);
    addBlock(agedBronzeMat, 1.1, 0.05, 9.8, 0, 1.31, -4.4, 0, 0, 0.01);
    addBlock(warmBronzeMat, 0.10, 0.06, 9.8, -1.42, 1.31, -4.4, 0, 0, 0.01);
    addBlock(warmBronzeMat, 0.10, 0.06, 9.8, 1.42, 1.31, -4.4, 0, 0, 0.01);

    addBlock(dressedStoneMat, 0.45, 9.2, 9.6, -2.06, 5.65, -4.7, 0, 0, 0.03);
    addBlock(dressedStoneMat, 0.45, 9.2, 9.6, 2.06, 5.65, -4.7, 0, 0, 0.03);
    addBlock(dressedStoneMat, 4.4, 0.45, 9.6, 0, 10.18, -4.7, 0, 0, 0.03);

    for (const zBay of [-2.4, -5.2, -8.0]) {
      const rib = new THREE.Mesh(
        track(createPortalFrameGeometry(4.25, 9.05, 3.52, 8.32, 0.65, 0.56, 0.62, 0.03)),
        darkTitaniumMat
      );
      rib.position.set(0, 5.65, zBay);
      rib.receiveShadow = true;
      monument.add(rib);

      const ribBronze = new THREE.Mesh(
        track(createPortalFrameGeometry(3.64, 8.44, 3.48, 8.28, 0.58, 0.55, 0.16, 0.015)),
        agedBronzeMat
      );
      ribBronze.position.set(0, 5.65, zBay + 0.26);
      monument.add(ribBronze);

      addBlock(stoneMat, 0.34, 8.2, 0.55, -1.78, 5.35, zBay + 1.25, 0, 0, 0.035);
      addBlock(stoneMat, 0.34, 8.2, 0.55, 1.78, 5.35, zBay + 1.25, 0, 0, 0.035);
      addBlock(agedBronzeMat, 0.08, 7.8, 0.14, -1.62, 5.35, zBay + 1.25, 0, 0, 0.01);
      addBlock(agedBronzeMat, 0.08, 7.8, 0.14, 1.62, 5.35, zBay + 1.25, 0, 0, 0.01);
      addBlock(darkTitaniumMat, 3.8, 0.32, 0.48, 0, 9.82, zBay + 1.25, 0, 0, 0.025);
    }

    const exitFrame = new THREE.Mesh(
      track(createPortalFrameGeometry(4.4, 9.2, 3.62, 8.42, 0.66, 0.58, 0.75, 0.035)),
      warmBronzeMat
    );
    exitFrame.position.set(0, 5.65, -9.35);
    monument.add(exitFrame);

    // 5. THE INTELLIGENCE EXPANSE (3-layer cosmic world + organic neural architecture)
    const vistaMat = track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          vec2 hash2(vec2 p) {
            return vec2(hash(p), hash(p + vec2(37.2, 91.7)));
          }
          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }
          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 5; i++) {
              v += a * noise(p);
              p *= 2.04;
              a *= 0.5;
            }
            return v;
          }
          void main() {
            vec2 c = vUv - 0.5;
            vec2 p = c * vec2(2.8, 2.1);

            vec2 warp = vec2(fbm(p * 1.2 + vec2(1.3, 0.4)), fbm(p * 1.2 + vec2(4.1, 2.7)));
            float dustA = fbm(p * 1.7 + warp * 0.85);
            float dustB = fbm(p * 2.9 - warp * 0.65 + vec2(2.2, -1.1));

            float edgeFade = smoothstep(0.02, 0.24, vUv.y) * smoothstep(0.98, 0.74, vUv.y) *
                             smoothstep(0.02, 0.20, vUv.x) * smoothstep(0.98, 0.80, vUv.x);

            float horizonY = vUv.y - 0.34;
            float horizonBand = exp(-pow(horizonY * 6.5, 2.0)) * smoothstep(-0.18, 0.04, horizonY);
            float focalDist = length(vec2(c.x * 1.35, (vUv.y - 0.36) * 2.1));
            float focalCore = exp(-focalDist * 3.8);

            vec3 voidCol = vec3(0.002, 0.003, 0.008);
            vec3 indigoCol = vec3(0.035, 0.060, 0.125);
            vec3 tealCol = vec3(0.10, 0.34, 0.42);
            vec3 amberHorizon = vec3(0.72, 0.42, 0.20);
            vec3 goldCore = vec3(0.92, 0.74, 0.46);

            vec3 col = voidCol;
            col += indigoCol * smoothstep(0.25, 0.72, dustA) * edgeFade;
            col += tealCol * smoothstep(0.46, 0.82, dustB) * (0.35 + 0.65 * smoothstep(0.25, 0.75, vUv.y)) * 0.62 * edgeFade;
            col += amberHorizon * horizonBand * (0.55 + 0.45 * dustA) * 0.78 * edgeFade;
            col += goldCore * focalCore * (0.45 + 0.55 * dustA) * 0.88 * edgeFade;

            vec2 starGrid = vUv * vec2(78.0, 58.0);
            vec2 cell = floor(starGrid);
            vec2 local = fract(starGrid) - 0.5;
            vec2 rnd = hash2(cell);
            if (rnd.x > 0.945) {
              vec2 offset = (rnd - 0.5) * 0.55;
              float d = length(local - offset);
              float star = smoothstep(0.13, 0.015, d);
              vec3 starTint = mix(vec3(0.72, 0.86, 0.95), vec3(0.96, 0.84, 0.68), rnd.y);
              col += starTint * star * (0.40 + 0.55 * rnd.y) * edgeFade;
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    const vistaShellGeo = track(
      new THREE.CylinderGeometry(10.0, 10.0, 9.26, 40, 1, true, Math.PI * 0.80, Math.PI * 0.40)
    );
    const vistaShell = new THREE.Mesh(vistaShellGeo, vistaMat);
    vistaShell.position.set(0, 5.79, -11.5);
    monument.add(vistaShell);

    const cosmicVoidMat = track(
      new THREE.MeshBasicMaterial({
        color: "#020308",
        fog: false,
      })
    );
    const cosmicFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(13.0, 13.5)), cosmicVoidMat);
    cosmicFloor.rotation.x = -Math.PI / 2;
    cosmicFloor.position.set(0, 1.16, -15.6);
    monument.add(cosmicFloor);

    const cosmicCeiling = new THREE.Mesh(track(new THREE.PlaneGeometry(13.0, 13.5)), cosmicVoidMat);
    cosmicCeiling.rotation.x = Math.PI / 2;
    cosmicCeiling.position.set(0, 10.42, -15.6);
    monument.add(cosmicCeiling);

    const horizonGeo = track(new THREE.PlaneGeometry(11.0, 3.2, 72, 6));
    const hPos = horizonGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < hPos.count; i++) {
      const hx = hPos.getX(i);
      const hy = hPos.getY(i);
      if (hy > 0) {
        const ridge =
          Math.sin(hx * 0.85 + 0.5) * 0.55 +
          Math.cos(hx * 2.1 - 0.8) * 0.32 +
          Math.sin(hx * 4.7) * 0.14;
        const valleyDip = 1.0 - 0.52 * Math.exp(-hx * hx * 0.55);
        hPos.setY(i, Math.max(0.25, (1.15 + ridge) * valleyDip));
      } else {
        hPos.setY(i, -1.6);
      }
    }
    horizonGeo.computeVertexNormals();
    const celestialSilhouetteMat = track(
      new THREE.MeshBasicMaterial({
        color: "#070b15",
        fog: false,
      })
    );
    const horizonRidge = new THREE.Mesh(horizonGeo, celestialSilhouetteMat);
    horizonRidge.position.set(0, 2.76, -19.2);
    monument.add(horizonRidge);

    const leftSpire = new THREE.Mesh(
      track(createBeveledBlockGeometry(0.42, 4.4, 0.42, 0.04)),
      celestialSilhouetteMat
    );
    leftSpire.position.set(-2.3, 3.35, -18.6);
    leftSpire.rotation.z = 0.04;
    monument.add(leftSpire);

    const rightSpire = new THREE.Mesh(
      track(createBeveledBlockGeometry(0.36, 3.9, 0.36, 0.04)),
      celestialSilhouetteMat
    );
    rightSpire.position.set(2.45, 3.15, -18.9);
    rightSpire.rotation.z = -0.05;
    monument.add(rightSpire);

    const addNebulaCloudLayer = (
      zPos: number,
      xOff: number,
      yOff: number,
      w: number,
      h: number,
      seedOffset: [number, number],
      coolWeight: number,
      opacityScale: number
    ) => {
      const geo = track(new THREE.PlaneGeometry(w, h));
      const mat = track(
        new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uSeed: { value: new THREE.Vector2(seedOffset[0], seedOffset[1]) },
            uCoolWeight: { value: coolWeight },
            uOpacity: { value: opacityScale },
          },
          vertexShader: `
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform vec2 uSeed;
            uniform float uCoolWeight;
            uniform float uOpacity;
            varying vec2 vUv;
            float hash(vec2 p) {
              return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
            }
            float noise(vec2 p) {
              vec2 i = floor(p);
              vec2 f = fract(p);
              vec2 u = f * f * (3.0 - 2.0 * f);
              return mix(
                mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
                u.y
              );
            }
            float fbm(vec2 p) {
              float v = 0.0;
              float a = 0.5;
              for (int i = 0; i < 4; i++) {
                v += a * noise(p);
                p *= 2.05;
                a *= 0.5;
              }
              return v;
            }
            void main() {
              vec2 c = vUv - 0.5;
              float radialMask = smoothstep(0.50, 0.14, length(c * vec2(1.15, 1.05)));
              float cloud = fbm(c * 3.4 + uSeed);
              float density = smoothstep(0.32, 0.78, cloud) * radialMask;
              vec3 teal = vec3(0.14, 0.44, 0.52);
              vec3 amber = vec3(0.74, 0.44, 0.22);
              vec3 col = mix(amber, teal, clamp(uCoolWeight + c.y * 0.45, 0.0, 1.0));
              gl_FragColor = vec4(col * density * uOpacity, density * uOpacity);
            }
          `,
        })
      );
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(xOff, yOff, zPos);
      monument.add(mesh);
    };
    addNebulaCloudLayer(-16.8, -0.35, 5.4, 8.8, 7.8, [1.2, 2.4], 0.65, 0.34);
    addNebulaCloudLayer(-14.2, 0.45, 4.9, 6.6, 6.8, [4.7, -1.8], 0.35, 0.28);
    addNebulaCloudLayer(-11.6, -0.15, 5.8, 4.8, 6.4, [-2.5, 3.1], 0.75, 0.18);
    addNebulaCloudLayer(-6.5, 0.0, 4.8, 3.4, 6.8, [0.4, 0.9], 0.50, 0.09);

    const particleCount = 110;
    const starPositions = new Float32Array(particleCount * 3);
    const starSeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 39.425) * 43758.5453;
      const r3 = s3 - Math.floor(s3);

      const zVal = -4.2 - r3 * 14.5;
      const spreadX = zVal < -9.5 ? 4.6 : 1.15;
      starPositions[i * 3] = (r1 - 0.5) * 2 * spreadX;
      starPositions[i * 3 + 1] = 2.0 + r2 * 7.2;
      starPositions[i * 3 + 2] = zVal;
      starSeeds[i] = r1;
    }
    const starFieldGeo = track(new THREE.BufferGeometry());
    starFieldGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starFieldGeo.setAttribute("aSeed", new THREE.BufferAttribute(starSeeds, 1));
    const starFieldMat = track(
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          attribute float aSeed;
          varying float vSeed;
          void main() {
            vSeed = aSeed;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp((15.0 + aSeed * 12.0) / max(-mvPos.z, 1.0), 1.6, 4.4);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          varying float vSeed;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            float alpha = smoothstep(0.5, 0.08, d);
            vec3 col = mix(vec3(0.42, 0.72, 0.80), vec3(0.88, 0.68, 0.44), vSeed);
            gl_FragColor = vec4(col, alpha * 0.48);
          }
        `,
      })
    );
    monument.add(new THREE.Points(starFieldGeo, starFieldMat));

    const neuralGroup = new THREE.Group();
    monument.add(neuralGroup);

    const copperMat = track(
      new THREE.MeshBasicMaterial({ color: "#b86b3e", transparent: true, opacity: 0.58 })
    );
    const cyanMat = track(
      new THREE.MeshBasicMaterial({ color: "#4896a6", transparent: true, opacity: 0.56 })
    );
    const goldMat = track(
      new THREE.MeshBasicMaterial({ color: "#cca058", transparent: true, opacity: 0.54 })
    );
    const synapseGeo = track(new THREE.SphereGeometry(0.019, 10, 10));

    const addNeuralCurve = (
      points: [number, number, number][],
      radius: number,
      mat: THREE.Material,
      junctionIdx?: number
    ) => {
      const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(vecs, false, "centripetal", 0.5);
      const tubeGeo = track(new THREE.TubeGeometry(curve, 64, radius, 6, false));
      neuralGroup.add(new THREE.Mesh(tubeGeo, mat));
      if (junctionIdx !== undefined && vecs[junctionIdx]) {
        const node = new THREE.Mesh(synapseGeo, mat);
        node.position.copy(vecs[junctionIdx]);
        neuralGroup.add(node);
      }
    };

    addNeuralCurve(
      [[-2.1, 2.7, -17.4], [-1.35, 3.6, -14.8], [-0.65, 4.4, -12.0], [-0.38, 5.2, -9.2], [-0.55, 6.1, -6.5]],
      0.0068,
      copperMat,
      2
    );
    addNeuralCurve([[-1.35, 3.6, -14.8], [-1.65, 4.8, -13.6], [-1.15, 6.2, -12.4]], 0.004, copperMat, 1);
    addNeuralCurve([[-0.65, 4.4, -12.0], [-0.15, 4.2, -10.8], [0.35, 4.6, -9.6]], 0.0038, copperMat);

    addNeuralCurve(
      [[2.05, 7.9, -17.2], [1.25, 6.8, -14.6], [0.62, 5.6, -11.9], [0.42, 4.7, -9.1], [0.65, 3.9, -6.6]],
      0.0068,
      cyanMat,
      2
    );
    addNeuralCurve([[1.25, 6.8, -14.6], [1.60, 5.4, -13.5], [1.10, 4.1, -12.5]], 0.004, cyanMat, 1);
    addNeuralCurve([[0.62, 5.6, -11.9], [0.05, 5.9, -10.6], [-0.45, 6.4, -9.5]], 0.0038, cyanMat);

    addNeuralCurve(
      [[0.10, 4.0, -17.6], [-0.18, 4.6, -15.0], [0.08, 5.3, -12.3], [0.24, 6.3, -9.6], [-0.08, 7.2, -7.2]],
      0.0062,
      goldMat,
      2
    );
    addNeuralCurve([[-0.18, 4.6, -15.0], [0.52, 4.9, -13.8], [0.95, 5.2, -12.6]], 0.0038, goldMat, 1);
    addNeuralCurve([[0.08, 5.3, -12.3], [-0.38, 4.9, -10.9], [-0.78, 4.4, -9.8]], 0.0036, goldMat);

    // 6. Sculpted Twilight Lighting
    const hemiLight = new THREE.HemisphereLight("#90a8cc", "#c48c5a", 1.3);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight("#ffd9ad", 2.55);
    sunLight.position.set(-22, 13.5, 5.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 80;
    sunLight.shadow.camera.left = -24;
    sunLight.shadow.camera.right = 24;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -12;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.radius = 3.0;
    sunLight.target.position.set(MONUMENT_X, 4.0, MONUMENT_Z);
    scene.add(sunLight);
    scene.add(sunLight.target);

    const skyFillLight = new THREE.DirectionalLight("#8fb0de", 1.38);
    skyFillLight.position.set(18, 13, 17);
    skyFillLight.target.position.set(MONUMENT_X, 5.2, MONUMENT_Z);
    scene.add(skyFillLight);
    scene.add(skyFillLight.target);

    const sandBounceLight = new THREE.DirectionalLight("#dfa670", 1.15);
    sandBounceLight.position.set(-2, 1.1, 10);
    sandBounceLight.target.position.set(MONUMENT_X, 5.5, MONUMENT_Z);
    scene.add(sandBounceLight);
    scene.add(sandBounceLight.target);

    const portalCopperLight = new THREE.PointLight("#de8c4f", 16.0, 22, 1.35);
    portalCopperLight.position.set(MONUMENT_X, baseGroundY + 4.8, MONUMENT_Z - 3.6);
    scene.add(portalCopperLight);

    const portalCyanLight = new THREE.PointLight("#56b8cc", 11.5, 20, 1.4);
    portalCyanLight.position.set(MONUMENT_X, baseGroundY + 6.4, MONUMENT_Z - 6.8);
    scene.add(portalCyanLight);

    const portalDeepFill = new THREE.PointLight("#d9a966", 10.5, 18, 1.35);
    portalDeepFill.position.set(MONUMENT_X, baseGroundY + 4.9, MONUMENT_Z - 10.5);
    scene.add(portalDeepFill);

    const portalSpillSpot = new THREE.SpotLight("#e39d62", 18.0, 18, Math.PI * 0.38, 0.65, 1.3);
    portalSpillSpot.position.set(MONUMENT_X, baseGroundY + 5.8, MONUMENT_Z - 4.2);
    portalSpillSpot.target.position.set(MONUMENT_X, baseGroundY + 1.2, MONUMENT_Z + 3.2);
    scene.add(portalSpillSpot);
    scene.add(portalSpillSpot.target);

    // 7. Custom Traveler Integration (preserved traveler_final.glb)
    let isDisposed = false;
    const assetLoader = new AssetLoader("/draco/");
    const travelerGroundY = getDuneHeight(TRAVELER_X, TRAVELER_Z);

    const contactCanvas = document.createElement("canvas");
    contactCanvas.width = 128;
    contactCanvas.height = 128;
    const contactCtx = contactCanvas.getContext("2d");
    if (contactCtx) {
      const grad = contactCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
      grad.addColorStop(0.0, "rgba(22, 15, 11, 0.42)");
      grad.addColorStop(0.55, "rgba(22, 15, 11, 0.18)");
      grad.addColorStop(1.0, "rgba(22, 15, 11, 0.0)");
      contactCtx.fillStyle = grad;
      contactCtx.fillRect(0, 0, 128, 128);
    }
    const contactTex = track(new THREE.CanvasTexture(contactCanvas));
    const contactGeo = track(new THREE.CircleGeometry(0.46, 24));
    contactGeo.rotateX(-Math.PI / 2);
    const contactMat = track(
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.position.set(TRAVELER_X, travelerGroundY + 0.008, TRAVELER_Z);
    scene.add(contactShadow);

    // Subtle demand-driven render loop (zero idle GPU burn on integrated graphics)
    let rafId: number | null = null;
    let currentFocus = portalFocusedRef.current ? 1 : 0;
    let currentPtrX = 0;
    let currentPtrY = 0;

    const renderFrame = () => {
      const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      const camCfg = getResponsiveCameraConfig(aspect);
      if (camera.fov !== camCfg.fov) {
        camera.fov = camCfg.fov;
        camera.updateProjectionMatrix();
      }

      const swayScale = reducedMotionRef.current ? 0 : aspect < 0.85 ? 0.18 : 0.36;
      camera.position.set(
        camCfg.pos.x + currentPtrX * swayScale,
        camCfg.pos.y + currentPtrY * (swayScale * 0.45),
        camCfg.pos.z
      );
      camera.lookAt(camCfg.target);

      portalCopperLight.intensity = 16.0 + currentFocus * 3.5;
      portalCyanLight.intensity = 11.5 + currentFocus * 2.5;
      portalSpillSpot.intensity = 18.0 + currentFocus * 4.0;

      renderer.render(scene, camera);
    };

    const tick = () => {
      rafId = null;
      if (isDisposed) return;

      const targetFocus = portalFocusedRef.current ? 1 : 0;
      const targetPtrX = reducedMotionRef.current ? 0 : pointerNdcRef.current.x;
      const targetPtrY = reducedMotionRef.current ? 0 : pointerNdcRef.current.y;

      const lerpFactor = reducedMotionRef.current ? 1 : 0.12;
      currentFocus += (targetFocus - currentFocus) * lerpFactor;
      currentPtrX += (targetPtrX - currentPtrX) * lerpFactor;
      currentPtrY += (targetPtrY - currentPtrY) * lerpFactor;

      renderFrame();

      const settled =
        Math.abs(targetFocus - currentFocus) < 0.005 &&
        Math.abs(targetPtrX - currentPtrX) < 0.005 &&
        Math.abs(targetPtrY - currentPtrY) < 0.005;

      if (!settled) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wakeRender = () => {
      if (isDisposed) return;
      if (reducedMotionRef.current) {
        currentFocus = portalFocusedRef.current ? 1 : 0;
        currentPtrX = 0;
        currentPtrY = 0;
        renderFrame();
        return;
      }
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeRenderRef.current = wakeRender;

    assetLoader
      .loadGLTF("/models/traveler_final.glb")
      .then((gltf) => {
        if (isDisposed) return;

        const traveler = gltf.scene;
        traveler.name = "Threshold_Traveler";
        traveler.position.set(TRAVELER_X, travelerGroundY, TRAVELER_Z);

        const dirToPortalX = MONUMENT_X - TRAVELER_X;
        const dirToPortalZ = MONUMENT_Z - TRAVELER_Z;
        traveler.rotation.y = -Math.atan2(dirToPortalX, -dirToPortalZ);

        traveler.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            track(child.geometry);
            const mats = Array.isArray(child.material)
              ? child.material
              : [child.material];
            for (const m of mats) {
              if (!m) continue;
              track(m);
              if (m instanceof THREE.MeshStandardMaterial) {
                if (m.map) track(m.map);
                if (m.roughnessMap) track(m.roughnessMap);
                if (m.normalMap) track(m.normalMap);
                if (m.metalnessMap) track(m.metalnessMap);
                if (m.aoMap) track(m.aoMap);
              }
            }
          }
        });

        scene.add(traveler);
        renderFrame();
      })
      .catch((err) => {
        console.error("Failed to load traveler_final.glb:", err);
      });

    THREE.DefaultLoadingManager.onLoad = () => {
      renderFrame();
    };
    renderFrame();

    const handleResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      const aspect = w / h;
      const camCfg = getResponsiveCameraConfig(aspect);
      camera.fov = camCfg.fov;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderFrame();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      isDisposed = true;
      wakeRenderRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      THREE.DefaultLoadingManager.onLoad = () => {};
      assetLoader.dispose();
      scene.clear();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 block h-full w-full"
    />
  );
}
