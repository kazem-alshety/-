import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { 
  DoorWindowDesign, 
  ProfileFinish, 
  UnityTransformMode, 
  UnityShadingMode, 
  GenerationEngineConfig, 
  SelectedPartItem 
} from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { UnityToolsPanel } from './UnityToolsPanel';
import { Import3DModal, Imported3DModelData } from './Import3DModal';
import { MaterialTextureModal } from './MaterialTextureModal';
import { InsertCavityModal } from './InsertCavityModal';
import { 
  Play, 
  RotateCcw, 
  Camera, 
  Sun, 
  Upload, 
  Eye, 
  EyeOff, 
  Sparkles,
  Maximize,
  ZoomIn,
  ZoomOut,
  Sliders,
  Ruler,
  Layers,
  Repeat,
  Compass,
  CheckCircle2,
  Box,
  Flame,
  Video,
  Film,
  Home,
  Trees,
  Download,
  X,
  Grid,
  Wrench,
  Cpu,
  Palette,
  DoorOpen,
  Crosshair,
  Lock,
  Unlock,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface Viewer3DProps {
  design: DoorWindowDesign;
  onUpdateDesign?: (design: DoorWindowDesign) => void;
  compact?: boolean;
  onClosePreview?: () => void;
  onExpandToFullTab?: () => void;
}

interface PieceAnnotation {
  id: string;
  nameAr: string;
  dimensionText: string;
  worldPos: THREE.Vector3;
  type: 'frame' | 'mullion' | 'sash' | 'glass' | 'hardware';
}

// ----------------------------------------------------
// 3D Canvas Billboard Text Sprite Generator (High-Contrast Measurement Badges)
// ----------------------------------------------------
function createTextSprite(
  text: string, 
  bgColor = 'rgba(15, 23, 42, 0.95)', 
  textColor = '#38bdf8', 
  fontSize = 32
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Rounded pill background
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(16, 16, 480, 96, 24);
  ctx.fill();

  // High contrast border
  ctx.strokeStyle = textColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(16, 16, 480, 96, 24);
  ctx.stroke();

  // Text with Cairo font
  ctx.fillStyle = textColor;
  ctx.font = `bold ${fontSize}px 'Cairo', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.65, 0.16, 1);
  sprite.renderOrder = 999;
  return sprite;
}

// ----------------------------------------------------
// High-Resolution Procedural Texture & HDR Environment Generators
// ----------------------------------------------------
function createSkyEnvironmentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Smooth Sky to Horizon Gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#0284c7'); // Zenith deep sky
  grad.addColorStop(0.40, '#38bdf8'); // Sky blue
  grad.addColorStop(0.50, '#f8fafc'); // Horizon bright atmospheric haze
  grad.addColorStop(0.53, '#94a3b8'); // Ground horizon line
  grad.addColorStop(0.72, '#475569'); // Architecture ground
  grad.addColorStop(1.0, '#1e293b'); // Nadir ground
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Intense Sun disc & atmospheric glare
  const sunGrad = ctx.createRadialGradient(280, 130, 8, 280, 130, 180);
  sunGrad.addColorStop(0, '#ffffff');
  sunGrad.addColorStop(0.12, 'rgba(255, 252, 240, 0.95)');
  sunGrad.addColorStop(0.45, 'rgba(253, 224, 71, 0.35)');
  sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0.0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(280, 130, 180, 0, Math.PI * 2);
  ctx.fill();

  // Subtle architectural clouds/sky reflections
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let i = 0; i < 5; i++) {
    const cx = (i * 200 + 80) % 1024;
    const cy = 110 + Math.sin(i * 1.5) * 35;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 140, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm interior bounce light in the lower half
  const bounceGrad = ctx.createRadialGradient(720, 360, 25, 720, 360, 230);
  bounceGrad.addColorStop(0, 'rgba(217, 119, 6, 0.35)');
  bounceGrad.addColorStop(1, 'rgba(217, 119, 6, 0.0)');
  ctx.fillStyle = bounceGrad;
  ctx.beginPath();
  ctx.arc(720, 360, 230, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

function createProceduralWoodTexture(woodType: 'oak' | 'walnut' | 'mahogany'): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bumpCtx = bumpCanvas.getContext('2d')!;

  // Color palettes
  let baseColor = '#9a5824';
  let grainColor = '#653110';
  let darkGrain = '#401804';

  if (woodType === 'walnut') {
    baseColor = '#4e2810';
    grainColor = '#2b1204';
    darkGrain = '#160801';
  } else if (woodType === 'mahogany') {
    baseColor = '#802410';
    grainColor = '#501103';
    darkGrain = '#2e0800';
  }

  // Base background
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, 512, 512);

  // Draw wavy annual growth rings and grain fibers
  for (let i = 0; i < 40; i++) {
    const y = i * 14;
    ctx.beginPath();
    ctx.moveTo(0, y);
    bumpCtx.beginPath();
    bumpCtx.moveTo(0, y);

    for (let x = 0; x <= 512; x += 16) {
      const wave = Math.sin(x * 0.02 + i * 0.5) * 8 + Math.sin(x * 0.05) * 3;
      ctx.lineTo(x, y + wave);
      bumpCtx.lineTo(x, y + wave);
    }

    ctx.strokeStyle = i % 2 === 0 ? grainColor : darkGrain;
    ctx.lineWidth = 2 + (i % 3);
    ctx.globalAlpha = 0.35 + (i % 4) * 0.1;
    ctx.stroke();

    bumpCtx.strokeStyle = i % 2 === 0 ? '#404040' : '#b0b0b0';
    bumpCtx.lineWidth = 1.5;
    bumpCtx.globalAlpha = 0.4;
    bumpCtx.stroke();
  }

  // Micro-fibers noise
  for (let f = 0; f < 300; f++) {
    const fx = Math.random() * 512;
    const fy = Math.random() * 512;
    const fLen = 30 + Math.random() * 80;
    ctx.fillStyle = grainColor;
    ctx.globalAlpha = 0.12;
    ctx.fillRect(fx, fy, fLen, 1);

    bumpCtx.fillStyle = '#ffffff';
    bumpCtx.globalAlpha = 0.15;
    bumpCtx.fillRect(fx, fy, fLen, 1);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 3);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(1, 3);

  return { map, bump };
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cccccc';
  ctx.fillRect(0, 0, 256, 256);

  // Brushed directional streaks
  for (let i = 0; i < 400; i++) {
    const y = Math.random() * 256;
    const val = 170 + Math.floor(Math.random() * 70);
    ctx.fillStyle = `rgb(${val},${val},${val})`;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, y, 256, 1 + Math.random() * 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tex;
}

function createParquetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b48a56'; // warm oak
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  const plankH = 128;
  const tones = ['#c49a64', '#ab7f4b', '#b98f58', '#a07442', '#cfa570'];

  for (let y = 0; y < 512; y += plankH) {
    const shift = (Math.floor(y / plankH) % 2) * (plankW / 2);
    for (let x = -plankW; x < 512 + plankW; x += plankW) {
      const px = x + shift;
      const tone = tones[Math.abs(Math.floor((px * 7 + y * 13) % tones.length))];
      ctx.fillStyle = tone;
      ctx.fillRect(px, y, plankW - 1.5, plankH - 1.5);

      // subtle wood grain lines inside each plank
      ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
      for (let g = 0; g < 4; g++) {
        ctx.fillRect(px + g * 15, y, 2, plankH);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createGrassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d6a2d'; // lush emerald lawn
  ctx.fillRect(0, 0, 256, 256);

  const greens = ['#387f38', '#255825', '#429342', '#1f481f', '#4ea34e'];
  for (let i = 0; i < 1500; i++) {
    const gx = Math.random() * 256;
    const gy = Math.random() * 256;
    ctx.fillStyle = greens[Math.floor(Math.random() * greens.length)];
    ctx.fillRect(gx, gy, 2 + Math.random() * 2, 4 + Math.random() * 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createStoneTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#64748b'; // slate grey stone
  ctx.fillRect(0, 0, 256, 256);

  // Stone grain noise
  for (let i = 0; i < 800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 3, 3);
  }

  // Paver grout border
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 252);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createFabricTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f4e5e'; // contemporary slate fabric
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let x = 0; x < 128; x += 4) {
    ctx.fillRect(x, 0, 2, 128);
  }
  for (let y = 0; y < 128; y += 4) {
    ctx.fillRect(0, y, 128, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createAbstractArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Warm textured canvas background
  ctx.fillStyle = '#f5f0ea';
  ctx.fillRect(0, 0, 256, 384);

  // Modern minimalist abstract geometric art
  ctx.fillStyle = '#b45309'; // warm ochre circle
  ctx.beginPath();
  ctx.arc(128, 140, 70, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b'; // sleek dark slate arc
  ctx.beginPath();
  ctx.arc(100, 230, 80, -Math.PI * 0.3, Math.PI * 0.5);
  ctx.lineWidth = 16;
  ctx.strokeStyle = '#1e293b';
  ctx.stroke();

  ctx.fillStyle = '#0284c7'; // cyan accent dot
  ctx.beginPath();
  ctx.arc(170, 260, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, 320);
  ctx.lineTo(216, 320);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export const Viewer3D: React.FC<Viewer3DProps> = ({ 
  design, 
  onUpdateDesign,
  compact = false,
  onClosePreview,
  onExpandToFullTab
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const dimensionsGroupRef = useRef<THREE.Group | null>(null);

  // Texture caches
  const texturesRef = useRef<{ [key: string]: any }>({});

  // ----------------------------------------------------
  // States
  // ----------------------------------------------------
  const [isOpen, setIsOpen] = useState(false);
  const [openProgress, setOpenProgress] = useState(0);
  const [finish, setFinish] = useState<ProfileFinish>(design.profileFinish || 'alu_white');
  const [showWall, setShowWall] = useState(!compact);
  const [isRendering, setIsRendering] = useState(false);
  
  // Realism & Environment Controls
  const [isUltraRealistic, setIsUltraRealistic] = useState(true);
  const [lightPreset, setLightPreset] = useState<'workshop' | 'daylight' | 'showroom'>('workshop');
  const [viewEnvironment, setViewEnvironment] = useState<'architectural_room' | 'studio'>(compact ? 'studio' : 'architectural_room');
  const [cameraPerspective, setCameraPerspective] = useState<'interior' | 'exterior' | 'orbit'>('orbit');
  const [showOverlays, setShowOverlays] = useState(true);

  // Cinematic Video Generation States
  const [isVideoRecording, setIsVideoRecording] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);

  // Dimension & Exploded View Controls
  const [show3DDimensions, setShow3DDimensions] = useState(true);
  const [isExploded, setIsExploded] = useState(false);
  const [explodeProgress, setExplodeProgress] = useState(0); // 0 (assembled) to 1 (fully exploded)
  const [isAutoRotating, setIsAutoRotating] = useState(false);
  const [zoomDistance, setZoomDistance] = useState(compact ? 4.2 : 3.4);

  // Unity Engine & Hierarchy / Inspector States
  const [showUnityPanel, setShowUnityPanel] = useState(!compact);
  const [selectedPart, setSelectedPart] = useState<SelectedPartItem | null>(null);
  const [transformMode, setTransformMode] = useState<UnityTransformMode>('translate');
  const [transformSpace, setTransformSpace] = useState<'world' | 'local'>('world');
  const [shadingMode, setShadingMode] = useState<UnityShadingMode>('shaded');
  const [gridSnapMm, setGridSnapMm] = useState<number>(10);

  // Unity Engine Active State (clean deactivation without lingering gizmo)
  const [isUnityEngineActive, setIsUnityEngineActive] = useState(true);
  const [showUnityGizmo, setShowUnityGizmo] = useState(true);
  const [isUnityPanelCollapsed, setIsUnityPanelCollapsed] = useState(false);
  const [isUnityPanelFloating, setIsUnityPanelFloating] = useState(false);

  // 3D Interactive Ruler States (point-to-point measurement in cm & fractions)
  const [isRulerActive, setIsRulerActive] = useState(false);
  const [rulerPoints, setRulerPoints] = useState<THREE.Vector3[]>([]);
  const [rulerMeasurement, setRulerMeasurement] = useState<{
    distCm: number;
    distMm: number;
    fracText: string;
    wholeCm: number;
    fractionMm: number;
  } | null>(null);
  const rulerGroupRef = useRef<THREE.Group | null>(null);

  // Modals for Textures, 3D Import, and Insert Cavity
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [isImport3DModalOpen, setIsImport3DModalOpen] = useState(false);
  const [isInsertModalOpen, setIsInsertModalOpen] = useState(false);
  const [importedModels, setImportedModels] = useState<Imported3DModelData[]>([]);
  const importedGroupRef = useRef<THREE.Group | null>(null);
  
  // High-Precision Generation Engine Config
  const [engineConfig, setEngineConfig] = useState<GenerationEngineConfig>({
    precisionMode: 'cnc_0_1mm',
    toleranceMm: 0.1,
    jointType: 'miter_45',
    thermalBreak: true,
    glazingType: 'double_24mm',
    epdmGaskets: true,
    drainageSlots: true,
    renderQuality: 'ultra_4k',
    shadowsQuality: 'high',
  });

  const transformControlsRef = useRef<TransformControls | null>(null);
  const selectionBoxRef = useRef<THREE.BoxHelper | null>(null);
  const isGizmoDraggingRef = useRef(false);
  const clickStartPosRef = useRef({ x: 0, y: 0 });

  const designRef = useRef(design);
  designRef.current = design;
  const onUpdateDesignRef = useRef(onUpdateDesign);
  onUpdateDesignRef.current = onUpdateDesign;
  const selectedPartRef = useRef(selectedPart);
  selectedPartRef.current = selectedPart;

  // Projected Badges on Screen
  const [screenAnnotations, setScreenAnnotations] = useState<Array<{ id: string; text: string; x: number; y: number; type: string }>>([]);
  const pieceWorldAnchorsRef = useRef<PieceAnnotation[]>([]);

  // Camera & Mouse / Touch Drag
  const isDraggingRef = useRef(false);
  const isPanningRef = useRef(false);
  const prevMouseRef = useRef({ x: 0, y: 0 });
  const rotationRef = useRef({ x: 0.18, y: -0.32 });
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const distanceRef = useRef(compact ? 4.2 : 3.4);
  const isAutoRotatingRef = useRef(false);
  isAutoRotatingRef.current = isAutoRotating;

  // Unified Pointer & Multi-Touch Gestures (1-Finger Orbit 360°, 2-Finger Pinch Zoom & Pan)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const initialPinchDistRef = useRef<number | null>(null);
  const initialDistanceRef = useRef<number>(3.4);

  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];

  // ----------------------------------------------------
  // ----------------------------------------------------
  // Material Builder (High-End Architectural Physical PBR)
  // ----------------------------------------------------
  const getProfileMaterial = (f: ProfileFinish): THREE.Material => {
    // Custom imported texture / material support (Blender & Adeko style)
    if (design.customTextureUrl || design.customTextureColor) {
      let mapTex: THREE.Texture | null = null;
      if (design.customTextureUrl) {
        if (!texturesRef.current[design.customTextureUrl]) {
          const tex = new THREE.TextureLoader().load(design.customTextureUrl);
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          const s = design.customTextureScale || 1.0;
          tex.repeat.set(s, s);
          texturesRef.current[design.customTextureUrl] = tex;
        }
        mapTex = texturesRef.current[design.customTextureUrl];
      }
      return new THREE.MeshPhysicalMaterial({
        color: design.customTextureColor ? new THREE.Color(design.customTextureColor) : 0x18181b,
        map: mapTex,
        metalness: design.customTextureMetalness ?? 0.85,
        roughness: design.customTextureRoughness ?? 0.35,
        clearcoat: (design.customTextureMetalness ?? 0.85) > 0.5 ? 0.4 : 0.1,
        clearcoatRoughness: 0.1,
        reflectivity: 0.9,
        envMapIntensity: 1.4,
      });
    }

    if (!texturesRef.current['brushed']) {
      texturesRef.current['brushed'] = createBrushedMetalTexture();
    }

    if (f.startsWith('wood_')) {
      const wtype = f === 'wood_walnut' ? 'walnut' : f === 'wood_mahogany' ? 'mahogany' : 'oak';
      if (!texturesRef.current[wtype]) {
        texturesRef.current[wtype] = createProceduralWoodTexture(wtype);
      }
      const { map, bump } = texturesRef.current[wtype];

      return new THREE.MeshPhysicalMaterial({
        map: isUltraRealistic ? map : null,
        bumpMap: isUltraRealistic ? bump : null,
        bumpScale: 0.005,
        color: isUltraRealistic ? 0xffffff : (wtype === 'walnut' ? 0x451a03 : wtype === 'mahogany' ? 0x7c2d12 : 0xa16207),
        roughness: 0.38,
        metalness: 0.04,
        clearcoat: 0.35,
        clearcoatRoughness: 0.2,
        reflectivity: 0.6,
        envMapIntensity: 1.1,
      });
    }

    switch (f) {
      case 'alu_black_matte':
        return new THREE.MeshPhysicalMaterial({
          color: 0x141416,
          metalness: 0.85,
          roughness: 0.28,
          clearcoat: 0.4,
          clearcoatRoughness: 0.18,
          reflectivity: 0.9,
          roughnessMap: isUltraRealistic ? texturesRef.current['brushed'] : null,
          envMapIntensity: 1.3,
        });
      case 'alu_silver_anodized':
        return new THREE.MeshPhysicalMaterial({
          color: 0xe2e8f0,
          metalness: 0.94,
          roughness: 0.18,
          clearcoat: 0.6,
          clearcoatRoughness: 0.1,
          reflectivity: 0.98,
          roughnessMap: isUltraRealistic ? texturesRef.current['brushed'] : null,
          envMapIntensity: 1.5,
        });
      case 'alu_bronze':
        return new THREE.MeshPhysicalMaterial({
          color: 0x453123,
          metalness: 0.88,
          roughness: 0.24,
          clearcoat: 0.45,
          clearcoatRoughness: 0.15,
          reflectivity: 0.92,
          envMapIntensity: 1.35,
        });
      case 'alu_champagne':
        return new THREE.MeshPhysicalMaterial({
          color: 0xd9c8b4,
          metalness: 0.9,
          roughness: 0.2,
          clearcoat: 0.5,
          clearcoatRoughness: 0.12,
          reflectivity: 0.95,
          envMapIntensity: 1.4,
        });
      case 'alu_white':
      default:
        return new THREE.MeshPhysicalMaterial({
          color: 0xf8fafc,
          metalness: 0.25,
          roughness: 0.22,
          clearcoat: 0.5,
          clearcoatRoughness: 0.15,
          reflectivity: 0.8,
          envMapIntensity: 1.2,
        });
    }
  };

  const getGlassMaterial = (glassType: string) => {
    if (glassType === 'wood_panel_solid' || glassType === 'wood_slats') {
      return getProfileMaterial(finish);
    }
    if (glassType === 'tinted_reflective_blue') {
      return new THREE.MeshPhysicalMaterial({
        color: 0x0369a1,
        metalness: 0.68,
        roughness: 0.04,
        transmission: isUltraRealistic ? 0.75 : 0.3,
        transparent: true,
        opacity: 0.7,
        ior: 1.54,
        thickness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        specularIntensity: 1.0,
        envMapIntensity: 1.6,
      });
    }
    if (glassType === 'tinted_reflective_grey') {
      return new THREE.MeshPhysicalMaterial({
        color: 0x334155,
        metalness: 0.72,
        roughness: 0.05,
        transmission: isUltraRealistic ? 0.72 : 0.25,
        transparent: true,
        opacity: 0.72,
        ior: 1.54,
        thickness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        specularIntensity: 1.0,
        envMapIntensity: 1.6,
      });
    }
    if (glassType === 'frosted_privacy') {
      return new THREE.MeshPhysicalMaterial({
        color: 0xf1f5f9,
        roughness: 0.75,
        transmission: 0.85,
        transparent: true,
        opacity: 0.85,
        ior: 1.48,
        thickness: 0.08,
      });
    }
    // Default Double Glazed Crystal Glass with True IOR & Reflections
    return new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      metalness: 0.04,
      roughness: 0.015,
      transmission: isUltraRealistic ? 0.95 : 0.85,
      transparent: true,
      opacity: 1,
      ior: 1.52,
      thickness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      specularIntensity: 1.0,
      specularColor: new THREE.Color(0xffffff),
      envMapIntensity: 1.5,
    });
  };

  // ----------------------------------------------------
  // Rebuild 3D Model with Dynamic Exploded View & Dimensions
  // ----------------------------------------------------
  const rebuildModel = () => {
    if (!modelGroupRef.current) return;
    const group = modelGroupRef.current;
    
    // Safely detach transform controls and hide selection box before touching scene graph
    if (transformControlsRef.current) {
      try {
        transformControlsRef.current.detach();
      } catch (e) {
        // ignore
      }
    }
    if (selectionBoxRef.current) {
      selectionBoxRef.current.visible = false;
    }

    // Clear old children
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
    }

    pieceWorldAnchorsRef.current = [];

    const scale = 0.001; // mm to meters
    const W = design.overallWidthMm * scale;
    const H = design.overallHeightMm * scale;
    const fw = (spec.frameWidth * scale);
    const fd = (spec.frameDepth * scale) * 1.5;
    const sw = (spec.sashWidth * scale);

    // Explode separation distance multiplier (0 to 0.45 meters)
    const expDist = explodeProgress * 0.45;

    const frameMat = getProfileMaterial(finish);
    if (shadingMode === 'wireframe') {
      (frameMat as any).wireframe = true;
    } else {
      (frameMat as any).wireframe = false;
    }

    const handleMat = new THREE.MeshStandardMaterial({ 
      color: 0x22262d, 
      metalness: 0.95, 
      roughness: 0.15,
      wireframe: shadingMode === 'wireframe'
    });

    const polyamideMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.7,
      metalness: 0.1,
      wireframe: shadingMode === 'wireframe'
    });

    // 1. OUTER FRAME (4 profiles with miters)
    // Bottom Frame Bar
    const bottomGeo = new THREE.BoxGeometry(W, fw, fd);
    const bottomMesh = new THREE.Mesh(bottomGeo, frameMat);
    bottomMesh.position.set(0, fw / 2 - expDist * 1.4, 0);
    bottomMesh.castShadow = true;
    bottomMesh.receiveShadow = true;
    bottomMesh.userData = {
      id: 'frame_bottom',
      type: 'frame',
      nameAr: 'حلق سفلي',
      dimensionsMm: { width: design.overallWidthMm, height: spec.frameWidth, depth: spec.frameDepth },
    };
    group.add(bottomMesh);

    // Thermal break polyamide core
    if (engineConfig.thermalBreak) {
      const tbGeo = new THREE.BoxGeometry(W - 0.002, fw * 0.28, fd * 0.18);
      const tbMesh = new THREE.Mesh(tbGeo, polyamideMat);
      tbMesh.position.copy(bottomMesh.position);
      group.add(tbMesh);
    }

    pieceWorldAnchorsRef.current.push({
      id: 'frame_bottom',
      nameAr: 'حلق سفلي',
      dimensionText: `${design.overallWidthMm} مم @ 45°`,
      worldPos: new THREE.Vector3(0, fw / 2 - expDist * 1.4 - H / 2, 0),
      type: 'frame',
    });

    // Top Frame Bar
    const topGeo = new THREE.BoxGeometry(W, fw, fd);
    const topMesh = new THREE.Mesh(topGeo, frameMat);
    topMesh.position.set(0, H - fw / 2 + expDist * 1.4, 0);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    topMesh.userData = {
      id: 'frame_top',
      type: 'frame',
      nameAr: 'حلق علوي',
      dimensionsMm: { width: design.overallWidthMm, height: spec.frameWidth, depth: spec.frameDepth },
    };
    group.add(topMesh);

    if (engineConfig.thermalBreak) {
      const tbGeo = new THREE.BoxGeometry(W - 0.002, fw * 0.28, fd * 0.18);
      const tbMesh = new THREE.Mesh(tbGeo, polyamideMat);
      tbMesh.position.copy(topMesh.position);
      group.add(tbMesh);
    }

    pieceWorldAnchorsRef.current.push({
      id: 'frame_top',
      nameAr: 'حلق علوي',
      dimensionText: `${design.overallWidthMm} مم @ 45°`,
      worldPos: new THREE.Vector3(0, H - fw / 2 + expDist * 1.4 - H / 2, 0),
      type: 'frame',
    });

    // Left Jamb Profile
    const sideGeo = new THREE.BoxGeometry(fw, H - 2 * fw, fd);
    const leftMesh = new THREE.Mesh(sideGeo, frameMat);
    leftMesh.position.set(-W / 2 + fw / 2 - expDist * 1.4, H / 2, 0);
    leftMesh.castShadow = true;
    leftMesh.receiveShadow = true;
    leftMesh.userData = {
      id: 'frame_left',
      type: 'frame',
      nameAr: 'حلق أيسر',
      dimensionsMm: { width: spec.frameWidth, height: design.overallHeightMm, depth: spec.frameDepth },
    };
    group.add(leftMesh);

    pieceWorldAnchorsRef.current.push({
      id: 'frame_left',
      nameAr: 'حلق أيسر',
      dimensionText: `${design.overallHeightMm} مم @ 45°`,
      worldPos: new THREE.Vector3(-W / 2 + fw / 2 - expDist * 1.4, 0, 0),
      type: 'frame',
    });

    // Right Jamb Profile
    const rightMesh = new THREE.Mesh(sideGeo, frameMat);
    rightMesh.position.set(W / 2 - fw / 2 + expDist * 1.4, H / 2, 0);
    rightMesh.castShadow = true;
    rightMesh.receiveShadow = true;
    rightMesh.userData = {
      id: 'frame_right',
      type: 'frame',
      nameAr: 'حلق أيمن',
      dimensionsMm: { width: spec.frameWidth, height: design.overallHeightMm, depth: spec.frameDepth },
    };
    group.add(rightMesh);

    pieceWorldAnchorsRef.current.push({
      id: 'frame_right',
      nameAr: 'حلق أيمن',
      dimensionText: `${design.overallHeightMm} مم @ 45°`,
      worldPos: new THREE.Vector3(W / 2 - fw / 2 + expDist * 1.4, 0, 0),
      type: 'frame',
    });

    // 2. MULLIONS (T-Dividers)
    design.mullions.forEach((mul, mulIdx) => {
      const th = mul.thicknessMm * scale;
      if (mul.orientation === 'horizontal') {
        const y = mul.positionMm * scale;
        const mulGeo = new THREE.BoxGeometry(W - 2 * fw, th, fd * 0.9);
        const mulMesh = new THREE.Mesh(mulGeo, frameMat);
        const yOffset = (y > H / 2 ? 1 : -1) * expDist * 0.6;
        mulMesh.position.set(0, y + yOffset, expDist * 0.8);
        mulMesh.castShadow = true;
        mulMesh.userData = {
          id: mul.id,
          type: 'mullion',
          mullionId: mul.id,
          orientation: mul.orientation,
          positionMm: mul.positionMm,
          nameAr: `قاطع أفقي #${mulIdx + 1}`,
          dimensionsMm: { width: Math.round(design.overallWidthMm - 2 * spec.frameWidth), height: mul.thicknessMm, depth: spec.frameDepth * 0.9 }
        };
        group.add(mulMesh);

        if (engineConfig.thermalBreak) {
          const tbGeo = new THREE.BoxGeometry(W - 2 * fw, th * 0.28, fd * 0.18);
          const tbMesh = new THREE.Mesh(tbGeo, polyamideMat);
          tbMesh.position.copy(mulMesh.position);
          group.add(tbMesh);
        }

        pieceWorldAnchorsRef.current.push({
          id: `mul_${mulIdx}`,
          nameAr: `قاطع أفقي #${mulIdx + 1}`,
          dimensionText: `${Math.round(design.overallWidthMm - 2 * spec.frameWidth)} مم @ 90°`,
          worldPos: new THREE.Vector3(0, y + yOffset - H / 2, expDist * 0.8),
          type: 'mullion',
        });
      } else {
        const x = (-W / 2 + fw) + (mul.positionMm * scale);
        const mulGeo = new THREE.BoxGeometry(th, H - 2 * fw, fd * 0.9);
        const mulMesh = new THREE.Mesh(mulGeo, frameMat);
        const xOffset = (x > 0 ? 1 : -1) * expDist * 0.6;
        mulMesh.position.set(x + xOffset, H / 2, expDist * 0.8);
        mulMesh.castShadow = true;
        mulMesh.userData = {
          id: mul.id,
          type: 'mullion',
          mullionId: mul.id,
          orientation: mul.orientation,
          positionMm: mul.positionMm,
          nameAr: `قاطع عمودي #${mulIdx + 1}`,
          dimensionsMm: { width: mul.thicknessMm, height: Math.round(design.overallHeightMm - 2 * spec.frameWidth), depth: spec.frameDepth * 0.9 }
        };
        group.add(mulMesh);

        if (engineConfig.thermalBreak) {
          const tbGeo = new THREE.BoxGeometry(th * 0.28, H - 2 * fw, fd * 0.18);
          const tbMesh = new THREE.Mesh(tbGeo, polyamideMat);
          tbMesh.position.copy(mulMesh.position);
          group.add(tbMesh);
        }

        pieceWorldAnchorsRef.current.push({
          id: `mul_${mulIdx}`,
          nameAr: `قاطع عمودي #${mulIdx + 1}`,
          dimensionText: `${Math.round(design.overallHeightMm - 2 * spec.frameWidth)} مم @ 90°`,
          worldPos: new THREE.Vector3(x + xOffset, 0, expDist * 0.8),
          type: 'mullion',
        });
      }
    });

    // 3. SASHES, GLASS, AND HARDWARE
    design.sashes.forEach((sash, idx) => {
      const sashGroup = new THREE.Group();
      
      const bayW = (W - 2 * fw) * sash.widthRatio;
      const bayH = (H - 2 * fw) * sash.heightRatio;
      const bayCenterX = -W / 2 + fw + (W - 2 * fw) * (sash.xRatio + sash.widthRatio / 2);
      const bayCenterY = fw + (H - 2 * fw) * (sash.yRatio + sash.heightRatio / 2);

      const glassMat = getGlassMaterial(sash.glassType);
      if (shadingMode === 'wireframe') (glassMat as any).wireframe = true;

      // Exploded forward displacement for sashes
      const sashZ = expDist * 1.6;

      sashGroup.userData = {
        id: sash.id,
        type: 'sash',
        sashId: sash.id,
        nameAr: `ضلفة #${idx + 1} (${sash.type})`,
        dimensionsMm: {
          width: Math.round(bayW * 1000),
          height: Math.round(bayH * 1000),
        }
      };

      if (sash.type !== 'fixed') {
        const sashSd = fd * 0.75;
        const subExp = expDist * 0.45;

        // Sash Bottom & Top profiles
        const sHorizGeo = new THREE.BoxGeometry(bayW, sw, sashSd);
        const sBottom = new THREE.Mesh(sHorizGeo, frameMat);
        sBottom.position.set(0, -bayH / 2 + sw / 2 - subExp, 0);
        sBottom.castShadow = true;
        sBottom.userData = { ...sashGroup.userData, subPart: 'bottom_rail' };
        sashGroup.add(sBottom);

        const sTop = new THREE.Mesh(sHorizGeo, frameMat);
        sTop.position.set(0, bayH / 2 - sw / 2 + subExp, 0);
        sTop.castShadow = true;
        sTop.userData = { ...sashGroup.userData, subPart: 'top_rail' };
        sashGroup.add(sTop);

        // Sash Left & Right profiles
        const sVertGeo = new THREE.BoxGeometry(sw, bayH - 2 * sw, sashSd);
        const sLeft = new THREE.Mesh(sVertGeo, frameMat);
        sLeft.position.set(-bayW / 2 + sw / 2 - subExp, 0, 0);
        sLeft.castShadow = true;
        sLeft.userData = { ...sashGroup.userData, subPart: 'left_stile' };
        sashGroup.add(sLeft);

        const sRight = new THREE.Mesh(sVertGeo, frameMat);
        sRight.position.set(bayW / 2 - sw / 2 + subExp, 0, 0);
        sRight.castShadow = true;
        sRight.userData = { ...sashGroup.userData, subPart: 'right_stile' };
        sashGroup.add(sRight);

        // Glass Pane (Explodes further forward)
        const glassGeo = new THREE.BoxGeometry(bayW - 2 * sw, bayH - 2 * sw, 0.018);
        const glassMesh = new THREE.Mesh(glassGeo, glassMat);
        glassMesh.position.set(0, 0, expDist * 1.5);
        glassMesh.castShadow = true;
        glassMesh.userData = { id: `glass_${sash.id}`, type: 'glass', sashId: sash.id, nameAr: `لوح زجاج (${sash.glassType})` };
        sashGroup.add(glassMesh);

        // Double glazing aluminum spacer bar outline
        if (engineConfig.glazingType === 'double_24mm') {
          const spacerGeo = new THREE.BoxGeometry(bayW - 2 * sw, bayH - 2 * sw, 0.012);
          const spacerEdges = new THREE.EdgesGeometry(spacerGeo);
          const spacerMat = new THREE.LineBasicMaterial({ color: 0x64748b, linewidth: 2 });
          const spacerLines = new THREE.LineSegments(spacerEdges, spacerMat);
          spacerLines.position.copy(glassMesh.position);
          sashGroup.add(spacerLines);
        }

        // Architectural Modern Lever Handle
        const handleGroup = new THREE.Group();
        const handlePlate = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.18, 0.005), handleMat);
        const handleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.04, 16), handleMat);
        handleShaft.rotation.x = Math.PI / 2;
        handleShaft.position.set(0, 0.03, 0.02);
        
        const handleLever = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.016, 0.012), handleMat);
        handleLever.position.set(0.05, 0.03, 0.04);
        
        handleGroup.add(handlePlate);
        handleGroup.add(handleShaft);
        handleGroup.add(handleLever);
        handleGroup.userData = { id: `handle_${sash.id}`, type: 'hardware', sashId: sash.id, nameAr: 'مقبض ألومنيوم عصري' };

        const handleX = sash.type === 'hinged_left' ? bayW / 2 - sw / 2 : -bayW / 2 + sw / 2;
        handleGroup.position.set(handleX, 0, sashSd / 2 + 0.01 + expDist * 2.2);
        sashGroup.add(handleGroup);

        // Stainless Steel Barrel Hinges
        const hingeMat = new THREE.MeshStandardMaterial({ color: 0xc8c8c8, metalness: 0.95, roughness: 0.15 });
        const hingeGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.07, 16);
        const hingeX = sash.type === 'hinged_left' ? -bayW / 2 - subExp * 1.2 : bayW / 2 + subExp * 1.2;

        const topHinge = new THREE.Mesh(hingeGeo, hingeMat);
        topHinge.position.set(hingeX, bayH * 0.35, 0);
        sashGroup.add(topHinge);

        const bottomHinge = new THREE.Mesh(hingeGeo, hingeMat);
        bottomHinge.position.set(hingeX, -bayH * 0.35, 0);
        sashGroup.add(bottomHinge);

        // Opening animation and position
        if (sash.type.includes('sliding')) {
          const slideOffset = (bayW * 0.85) * openProgress;
          sashGroup.position.set(bayCenterX + (idx % 2 === 0 ? slideOffset : -slideOffset), bayCenterY, sashZ + (idx % 2 === 0 ? 0.015 : -0.015));
        } else if (sash.type === 'hinged_left') {
          sashGroup.position.set(bayCenterX - bayW / 2, bayCenterY, sashZ);
          sashGroup.rotation.y = (Math.PI / 2.2) * openProgress;
          sBottom.position.x += bayW / 2;
          sTop.position.x += bayW / 2;
          sLeft.position.x += bayW / 2;
          sRight.position.x += bayW / 2;
          glassMesh.position.x += bayW / 2;
          handleGroup.position.x += bayW / 2;
          topHinge.position.x += bayW / 2;
          bottomHinge.position.x += bayW / 2;
        } else if (sash.type === 'hinged_right') {
          sashGroup.position.set(bayCenterX + bayW / 2, bayCenterY, sashZ);
          sashGroup.rotation.y = -(Math.PI / 2.2) * openProgress;
          sBottom.position.x -= bayW / 2;
          sTop.position.x -= bayW / 2;
          sLeft.position.x -= bayW / 2;
          sRight.position.x -= bayW / 2;
          glassMesh.position.x -= bayW / 2;
          handleGroup.position.x -= bayW / 2;
          topHinge.position.x -= bayW / 2;
          bottomHinge.position.x -= bayW / 2;
        } else {
          sashGroup.position.set(bayCenterX, bayCenterY, sashZ);
        }

        pieceWorldAnchorsRef.current.push({
          id: `sash_${idx}`,
          nameAr: `ضلفة #${idx + 1}`,
          dimensionText: `${Math.round(bayW * 1000)} × ${Math.round(bayH * 1000)} مم`,
          worldPos: new THREE.Vector3(bayCenterX, bayCenterY - H / 2, sashZ),
          type: 'sash',
        });

        pieceWorldAnchorsRef.current.push({
          id: `glass_${idx}`,
          nameAr: `لوح زجاج #${idx + 1}`,
          dimensionText: `${Math.round((bayW - 2 * sw) * 1000)} × ${Math.round((bayH - 2 * sw) * 1000)} مم`,
          worldPos: new THREE.Vector3(bayCenterX, bayCenterY - H / 2, sashZ + expDist * 1.5),
          type: 'glass',
        });

      } else {
        // Fixed Glass Pane
        const fixedGlassGeo = new THREE.BoxGeometry(bayW, bayH, 0.014);
        const fixedMesh = new THREE.Mesh(fixedGlassGeo, glassMat);
        fixedMesh.castShadow = true;
        fixedMesh.userData = { id: sash.id, type: 'sash', sashId: sash.id, nameAr: `زجاج ثابت #${idx + 1}` };
        sashGroup.add(fixedMesh);
        sashGroup.position.set(bayCenterX, bayCenterY, sashZ);

        pieceWorldAnchorsRef.current.push({
          id: `fixed_glass_${idx}`,
          nameAr: `زجاج ثابت #${idx + 1}`,
          dimensionText: `${Math.round(bayW * 1000)} × ${Math.round(bayH * 1000)} مم`,
          worldPos: new THREE.Vector3(bayCenterX, bayCenterY - H / 2, sashZ),
          type: 'glass',
        });
      }

      group.add(sashGroup);
    });

    // 4. Surrounding Architectural Wall & Environment (Villa, Room & Garden)
    if (showWall) {
      if (!texturesRef.current['parquet']) texturesRef.current['parquet'] = createParquetTexture();
      if (!texturesRef.current['grass']) texturesRef.current['grass'] = createGrassTexture();
      if (!texturesRef.current['stone_tile']) texturesRef.current['stone_tile'] = createStoneTileTexture();
      if (!texturesRef.current['fabric']) texturesRef.current['fabric'] = createFabricTexture();
      if (!texturesRef.current['abstract_art']) texturesRef.current['abstract_art'] = createAbstractArtTexture();

      if (viewEnvironment === 'architectural_room') {
        const wallThick = 0.32;
        const wallHeight = Math.max(H + 1.2, 3.2);
        const wallWidth = Math.max(W + 2.4, 4.4);

        // Exterior Facade Material (Natural Travertine / Limestone Stucco)
        const extWallMat = new THREE.MeshStandardMaterial({
          color: 0xdfd9ce,
          roughness: 0.9,
          metalness: 0.05,
        });

        const leftW = (wallWidth - W) / 2;
        const rightW = (wallWidth - W) / 2;
        const topH = (wallHeight - H);

        // Left Wall
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(leftW, wallHeight, wallThick), extWallMat);
        leftWall.position.set(-W / 2 - leftW / 2 - expDist * 0.5, wallHeight / 2 - 0.05, -wallThick / 2 + fd / 2);
        leftWall.castShadow = true;
        leftWall.receiveShadow = true;
        group.add(leftWall);

        // Right Wall
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(rightW, wallHeight, wallThick), extWallMat);
        rightWall.position.set(W / 2 + rightW / 2 + expDist * 0.5, wallHeight / 2 - 0.05, -wallThick / 2 + fd / 2);
        rightWall.castShadow = true;
        rightWall.receiveShadow = true;
        group.add(rightWall);

        // Top Lintel Wall
        const topWall = new THREE.Mesh(new THREE.BoxGeometry(W, topH, wallThick), extWallMat);
        topWall.position.set(0, H + topH / 2 + expDist * 0.5, -wallThick / 2 + fd / 2);
        topWall.castShadow = true;
        topWall.receiveShadow = true;
        group.add(topWall);

        // Exterior Protruding Stone Sill (جلسة خارجية حجرية)
        const extSillMat = new THREE.MeshStandardMaterial({
          color: 0xc4b9a8,
          roughness: 0.75,
          metalness: 0.1,
        });
        const extSill = new THREE.Mesh(new THREE.BoxGeometry(W + 0.16, 0.06, 0.22), extSillMat);
        extSill.position.set(0, -0.03 - expDist * 0.5, -wallThick + fd / 2 - 0.04);
        extSill.castShadow = true;
        extSill.receiveShadow = true;
        group.add(extSill);

        // Interior Sill (جلسة داخلية رخامية أنيقة)
        const intSillMat = new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.15,
          metalness: 0.1,
        });
        const intSill = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.04, 0.18), intSillMat);
        intSill.position.set(0, -0.02 - expDist * 0.5, fd / 2 + 0.06);
        intSill.receiveShadow = true;
        group.add(intSill);

        // --- A. INTERIOR DECORATED ROOM (من الداخل z > 0) ---
        const roomDepth = 3.6;
        const roomZ = roomDepth / 2 + fd / 2;

        // 1. Warm Parquet Floor (باركيه خشب طبيعي فاخر)
        const parquetMat = new THREE.MeshStandardMaterial({
          map: texturesRef.current['parquet'],
          roughness: 0.3,
          metalness: 0.05,
        });
        const parquetFloor = new THREE.Mesh(new THREE.BoxGeometry(wallWidth, 0.04, roomDepth), parquetMat);
        parquetFloor.position.set(0, -0.02 - expDist * 0.5, roomZ);
        parquetFloor.receiveShadow = true;
        group.add(parquetFloor);

        // 2. Interior Skirting Baseboards (نعلات جدارية خشبية بيضاء)
        const baseboardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
        const baseboardL = new THREE.Mesh(new THREE.BoxGeometry(leftW, 0.1, 0.02), baseboardMat);
        baseboardL.position.set(-W / 2 - leftW / 2, 0.05, fd / 2 + 0.01);
        group.add(baseboardL);

        const baseboardR = new THREE.Mesh(new THREE.BoxGeometry(rightW, 0.1, 0.02), baseboardMat);
        baseboardR.position.set(W / 2 + rightW / 2, 0.05, fd / 2 + 0.01);
        group.add(baseboardR);

        // 3. Interior Left Framing Wall
        const sideWallMat = new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.85 });
        const leftSideWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, wallHeight, roomDepth), sideWallMat);
        leftSideWall.position.set(-wallWidth / 2 + 0.09, wallHeight / 2 - 0.05, roomZ);
        leftSideWall.receiveShadow = true;
        group.add(leftSideWall);

        // 4. Framed Abstract Canvas Wall Art
        const artMat = new THREE.MeshStandardMaterial({ map: texturesRef.current['abstract_art'], roughness: 0.4 });
        const artCanvas = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.95, 0.65), artMat);
        artCanvas.position.set(-wallWidth / 2 + 0.2, H * 0.65, roomZ);
        artCanvas.castShadow = true;
        group.add(artCanvas);

        // Art Frame Trim (Black anodized aluminum)
        const artFrameMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.85, roughness: 0.2 });
        const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 0.7), artFrameMat);
        artFrame.position.set(-wallWidth / 2 + 0.19, H * 0.65, roomZ);
        group.add(artFrame);

        // 5. Contemporary Scandinavian Lounge Armchair / Sofa (أريكة ديكور عصرية)
        const sofaGroup = new THREE.Group();
        const fabricMat = new THREE.MeshStandardMaterial({
          map: texturesRef.current['fabric'],
          color: 0x334155,
          roughness: 0.75,
          metalness: 0.05,
        });
        const woodLegMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.4 });

        // Sofa Seat Base & Cushion
        const seatMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 0.78), fabricMat);
        seatMesh.position.set(0, 0.32, 0);
        seatMesh.castShadow = true;
        seatMesh.receiveShadow = true;
        sofaGroup.add(seatMesh);

        // Sofa Backrest
        const backMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.46, 0.18), fabricMat);
        backMesh.position.set(0, 0.62, 0.3);
        backMesh.castShadow = true;
        sofaGroup.add(backMesh);

        // Left & Right Armrests
        const armLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.76), fabricMat);
        armLeft.position.set(-0.46, 0.44, 0);
        armLeft.castShadow = true;
        sofaGroup.add(armLeft);

        const armRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.76), fabricMat);
        armRight.position.set(0.46, 0.44, 0);
        armRight.castShadow = true;
        sofaGroup.add(armRight);

        // 4 Angled Wood Legs
        const legPositions = [
          [-0.38, 0.11, -0.32],
          [0.38, 0.11, -0.32],
          [-0.38, 0.11, 0.32],
          [0.38, 0.11, 0.32]
        ];
        legPositions.forEach(([lx, ly, lz]) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.22, 12), woodLegMat);
          leg.position.set(lx, ly, lz);
          leg.castShadow = true;
          sofaGroup.add(leg);
        });

        // Decorative Ochre Accent Throw Pillow (وسادة زينة)
        const pillowMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.09), pillowMat);
        pillow.position.set(-0.18, 0.48, 0.22);
        pillow.rotation.set(-0.2, 0.15, 0.1);
        pillow.castShadow = true;
        sofaGroup.add(pillow);

        sofaGroup.position.set(W / 2 + 0.65, 0, 1.4);
        sofaGroup.rotation.y = -0.35;
        group.add(sofaGroup);

        // 6. Round Carrara Marble Coffee Table (طاولة شاي رخامية)
        const tableGroup = new THREE.Group();
        const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18, metalness: 0.1 });
        const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.025, 32), marbleMat);
        tableTop.position.set(0, 0.34, 0);
        tableTop.castShadow = true;
        tableTop.receiveShadow = true;
        tableGroup.add(tableTop);

        // Slim Black Table Legs
        const legMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.9, roughness: 0.2 });
        for (let i = 0; i < 3; i++) {
          const ang = (i * Math.PI * 2) / 3;
          const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8), legMat);
          tLeg.position.set(Math.cos(ang) * 0.2, 0.17, Math.sin(ang) * 0.2);
          tLeg.castShadow = true;
          tableGroup.add(tLeg);
        }

        // Ceramic Coffee Cup on Table
        const cupMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.06, 16), cupMat);
        cup.position.set(0.08, 0.38, 0.05);
        cup.castShadow = true;
        tableGroup.add(cup);

        // Open Sketchbook on Table
        const bookMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.14), bookMat);
        book.position.set(-0.06, 0.36, -0.04);
        book.rotation.y = 0.4;
        tableGroup.add(book);

        tableGroup.position.set(W / 2 + 0.2, 0, 1.05);
        group.add(tableGroup);

        // 7. Contemporary Floor Lamp (مصباح أرضي مودرن بإضاءة دافئة)
        const lampGroup = new THREE.Group();
        const lampStandMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.9, roughness: 0.2 });
        const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 24), lampStandMat);
        lampBase.position.set(0, 0.01, 0);
        lampGroup.add(lampBase);

        const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 12), lampStandMat);
        lampPole.position.set(0, 0.73, 0);
        lampGroup.add(lampPole);

        const shadeMat = new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.35,
          roughness: 0.6,
          transparent: true,
          opacity: 0.92,
        });
        const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.26, 24), shadeMat);
        shade.position.set(0, 1.4, 0);
        lampGroup.add(shade);

        lampGroup.position.set(W / 2 + 1.15, 0, 2.0);
        group.add(lampGroup);

        // 8. Indoor Botanical Plant in Ceramic Pot (نبتة زينة داخلية)
        const plantGroup = new THREE.Group();
        const potMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.32, 20), potMat);
        pot.position.set(0, 0.16, 0);
        pot.castShadow = true;
        plantGroup.add(pot);

        const soilMat = new THREE.MeshStandardMaterial({ color: 0x271910, roughness: 0.9 });
        const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 16), soilMat);
        soil.position.set(0, 0.31, 0);
        plantGroup.add(soil);

        // Lush Green Leaves
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.3, metalness: 0.1 });
        for (let l = 0; l < 7; l++) {
          const lAng = (l * Math.PI * 2) / 7;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.008, 0.28), leafMat);
          leaf.position.set(Math.cos(lAng) * 0.14, 0.44 + (l % 3) * 0.05, Math.sin(lAng) * 0.14);
          leaf.rotation.set(0.35 * Math.sin(lAng), lAng, 0.35 * Math.cos(lAng));
          leaf.castShadow = true;
          plantGroup.add(leaf);
        }

        plantGroup.position.set(-W / 2 - 0.45, 0, 1.1);
        group.add(plantGroup);

        // --- B. EXTERIOR VILLA FACADE & GARDEN (من الخارج z < 0) ---
        const gardenDepth = 4.2;
        const gardenZ = -gardenDepth / 2 - wallThick + fd / 2;

        // 1. Lush Emerald Garden Lawn (حديقة عشبية خضراء)
        const grassMat = new THREE.MeshStandardMaterial({
          map: texturesRef.current['grass'],
          roughness: 0.85,
          metalness: 0.02,
        });
        const gardenLawn = new THREE.Mesh(new THREE.BoxGeometry(wallWidth + 3.2, 0.03, gardenDepth), grassMat);
        gardenLawn.position.set(0, -0.015 - expDist * 0.5, gardenZ);
        gardenLawn.receiveShadow = true;
        group.add(gardenLawn);

        // 2. Natural Slate Stone Stepping Pathway (ممشى حجري طبيعي)
        const paverMat = new THREE.MeshStandardMaterial({
          map: texturesRef.current['stone_tile'],
          roughness: 0.7,
          metalness: 0.1,
        });
        const paverOffsets = [-0.45, -1.15, -1.85, -2.55, -3.25];
        paverOffsets.forEach((pz, pIdx) => {
          const paver = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.48), paverMat);
          const pxShift = (pIdx % 2 === 0 ? 0.04 : -0.04);
          paver.position.set(pxShift, 0.005 - expDist * 0.5, -wallThick + fd / 2 + pz);
          paver.receiveShadow = true;
          group.add(paver);
        });

        // 3. Manicured Spherical Garden Shrubs (شجيرات زينة خضراء)
        const shrubMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 });
        const shrub1 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), shrubMat);
        shrub1.position.set(-W / 2 - 0.7, 0.22, -wallThick + fd / 2 - 0.35);
        shrub1.castShadow = true;
        group.add(shrub1);

        const shrub2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), shrubMat);
        shrub2.position.set(-W / 2 - 1.05, 0.18, -wallThick + fd / 2 - 0.3);
        shrub2.castShadow = true;
        group.add(shrub2);

        const shrub3 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), shrubMat);
        shrub3.position.set(W / 2 + 0.85, 0.24, -wallThick + fd / 2 - 0.38);
        shrub3.castShadow = true;
        group.add(shrub3);

        // Exterior Architectural Wall Sconce Light
        const sconceMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.85, roughness: 0.2 });
        const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.08), sconceMat);
        sconce.position.set(W / 2 + 0.3, H * 0.65, -wallThick + fd / 2 - 0.02);
        group.add(sconce);

      } else {
        // Studio Workshop Mode (المحاكي المجرد)
        const wallMat = new THREE.MeshStandardMaterial({ 
          color: 0x1e293b, 
          roughness: 0.88, 
          metalness: 0.05 
        });
        const wallThick = 0.28;
        const wallHeight = H + 0.6;
        const wallWidth = W + 0.8;

        const leftWall = new THREE.Mesh(new THREE.BoxGeometry((wallWidth - W) / 2, wallHeight, wallThick), wallMat);
        leftWall.position.set(-W / 2 - (wallWidth - W) / 4 - expDist * 0.5, wallHeight / 2 - 0.1, -wallThick / 2 + fd / 2);
        leftWall.receiveShadow = true;
        group.add(leftWall);

        const rightWall = new THREE.Mesh(new THREE.BoxGeometry((wallWidth - W) / 2, wallHeight, wallThick), wallMat);
        rightWall.position.set(W / 2 + (wallWidth - W) / 4 + expDist * 0.5, wallHeight / 2 - 0.1, -wallThick / 2 + fd / 2);
        rightWall.receiveShadow = true;
        group.add(rightWall);

        const topWall = new THREE.Mesh(new THREE.BoxGeometry(W, (wallHeight - H) / 2 + 0.2, wallThick), wallMat);
        topWall.position.set(0, H + ((wallHeight - H) / 2 + 0.2) / 2 + expDist * 0.5, -wallThick / 2 + fd / 2);
        topWall.receiveShadow = true;
        group.add(topWall);

        const floorMat = new THREE.MeshStandardMaterial({ 
          color: 0x0f172a, 
          roughness: 0.35, 
          metalness: 0.2 
        });
        const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(wallWidth + 1.2, 0.04, 1.8), floorMat);
        floorMesh.position.set(0, -0.02 - expDist * 0.5, 0.4);
        floorMesh.receiveShadow = true;
        group.add(floorMesh);
      }
    }

    // 5. 3D Architectural CAD Dimension Lines in scene
    if (dimensionsGroupRef.current) {
      const dimGroup = dimensionsGroupRef.current;
      while (dimGroup.children.length > 0) {
        const c = dimGroup.children[0];
        dimGroup.remove(c);
        if ((c as any).geometry) (c as any).geometry.dispose();
      }

      if (show3DDimensions && explodeProgress < 0.2) {
        const lineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 });

        // Synchronize dimGroup coordinate system with modelGroup origin
        dimGroup.position.set(0, -H / 2, 0);

        // Overall Width Dimension line (hugging top frame profile)
        const topY = H + 0.06;
        const wGeo = new THREE.BufferGeometry().setFromPoints([
          // Extension line left
          new THREE.Vector3(-W / 2, H, 0),
          new THREE.Vector3(-W / 2, topY + 0.02, 0),
          // Extension line right
          new THREE.Vector3(W / 2, H, 0),
          new THREE.Vector3(W / 2, topY + 0.02, 0),
          // Horizontal dimension line
          new THREE.Vector3(-W / 2, topY, 0),
          new THREE.Vector3(W / 2, topY, 0),
          // 45° Tick left
          new THREE.Vector3(-W / 2 - 0.02, topY - 0.02, 0),
          new THREE.Vector3(-W / 2 + 0.02, topY + 0.02, 0),
          // 45° Tick right
          new THREE.Vector3(W / 2 - 0.02, topY - 0.02, 0),
          new THREE.Vector3(W / 2 + 0.02, topY + 0.02, 0),
        ]);
        const wLine = new THREE.LineSegments(wGeo, lineMat);
        dimGroup.add(wLine);

        // 3D Canvas Measurement Tag Sprite for Width (in cm & mm)
        const wCm = (design.overallWidthMm / 10).toFixed(1);
        const wSprite = createTextSprite(
          `${wCm} سم (${design.overallWidthMm} مم)`,
          'rgba(15, 23, 42, 0.92)',
          '#38bdf8',
          30
        );
        wSprite.position.set(0, topY + 0.06, 0.02);
        dimGroup.add(wSprite);

        // Overall Height Dimension line (hugging right frame profile)
        const rightX = W / 2 + 0.06;
        const hGeo = new THREE.BufferGeometry().setFromPoints([
          // Extension line bottom
          new THREE.Vector3(W / 2, 0, 0),
          new THREE.Vector3(rightX + 0.02, 0, 0),
          // Extension line top
          new THREE.Vector3(W / 2, H, 0),
          new THREE.Vector3(rightX + 0.02, H, 0),
          // Vertical dimension line
          new THREE.Vector3(rightX, 0, 0),
          new THREE.Vector3(rightX, H, 0),
          // 45° Tick bottom
          new THREE.Vector3(rightX - 0.02, -0.02, 0),
          new THREE.Vector3(rightX + 0.02, 0.02, 0),
          // 45° Tick top
          new THREE.Vector3(rightX - 0.02, H - 0.02, 0),
          new THREE.Vector3(rightX + 0.02, H + 0.02, 0),
        ]);
        const hLine = new THREE.LineSegments(hGeo, lineMat);
        dimGroup.add(hLine);

        // 3D Canvas Measurement Tag Sprite for Height (in cm & mm)
        const hCm = (design.overallHeightMm / 10).toFixed(1);
        const hSprite = createTextSprite(
          `${hCm} سم (${design.overallHeightMm} مم)`,
          'rgba(15, 23, 42, 0.92)',
          '#38bdf8',
          30
        );
        hSprite.position.set(rightX + 0.1, H / 2, 0.02);
        dimGroup.add(hSprite);
      }
    }

    // Center model at origin
    group.position.set(0, -H / 2, 0);

    // Safely reconnect selectedPart if it still exists in the newly built hierarchy
    const currPart = selectedPartRef.current;
    if (currPart && !isGizmoDraggingRef.current && transformControlsRef.current) {
      let targetObj: THREE.Object3D | null = null;
      group.traverse((child) => {
        if (child.userData?.id === currPart.id || child.userData?.mullionId === currPart.id || child.userData?.sashId === currPart.id) {
          if (!targetObj || child.userData?.id === currPart.id) {
            targetObj = child;
          }
        }
      });

      if (targetObj && (targetObj as THREE.Object3D).parent) {
        try {
          transformControlsRef.current.attach(targetObj);
          if (selectionBoxRef.current) {
            selectionBoxRef.current.setFromObject(targetObj);
            selectionBoxRef.current.visible = true;
          }
        } catch (e) {
          transformControlsRef.current.detach();
          if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
        }
      } else {
        setSelectedPart(null);
        if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
      }
    }
  };

  // ----------------------------------------------------
  // Exploded View Animation Loop (Disassembly & Reassembly from same button)
  // ----------------------------------------------------
  const explodeAnimRef = useRef<number | null>(null);

  const handleToggleExplode = () => {
    if (explodeAnimRef.current) {
      cancelAnimationFrame(explodeAnimRef.current);
      explodeAnimRef.current = null;
    }

    const nextState = !isExploded;
    setIsExploded(nextState);

    const target = nextState ? 1 : 0;
    const initial = explodeProgress;
    const startTime = performance.now();
    const duration = 750;

    const animateExplode = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Smooth easeInOutQuad
      const eased = progress < 0.5 
        ? 2 * progress * progress 
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      
      const currentVal = initial + (target - initial) * eased;
      setExplodeProgress(currentVal);

      if (progress < 1) {
        explodeAnimRef.current = requestAnimationFrame(animateExplode);
      } else {
        setExplodeProgress(target);
        explodeAnimRef.current = null;
      }
    };

    explodeAnimRef.current = requestAnimationFrame(animateExplode);
  };

  // ----------------------------------------------------
  // Opening Sash Animation Loop
  // ----------------------------------------------------
  useEffect(() => {
    let animId: number;
    const target = isOpen ? 1 : 0;
    const step = 0.045;

    const animate = () => {
      setOpenProgress(prev => {
        if (Math.abs(prev - target) < step) return target;
        return prev < target ? prev + step : prev - step;
      });
      if ((isOpen && openProgress < 1) || (!isOpen && openProgress > 0)) {
        animId = requestAnimationFrame(animate);
      }
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [isOpen]);

  // Rebuild model when design, finishes, explosion, or open state changes
  useEffect(() => {
    rebuildModel();
  }, [design, finish, showWall, viewEnvironment, openProgress, explodeProgress, isUltraRealistic, show3DDimensions]);

  // ----------------------------------------------------
  // Three.js Scene Setup & Render Loop
  // ----------------------------------------------------
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1d);

    // High-Resolution Procedural HDR Sky Environment for Photorealistic Reflections (Blender & Adeko quality)
    const envTexture = createSkyEnvironmentTexture();
    scene.environment = envTexture;
    sceneRef.current = scene;

    // 2. Camera
    const width = Math.max(container.clientWidth, 100);
    const height = Math.max(container.clientHeight, 100);
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, distanceRef.current);
    cameraRef.current = camera;

    // 3. Renderer with Photorealistic ACES Filmic Tone Mapping & Color Space
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      preserveDrawingBuffer: true, 
      powerPreference: 'high-performance' 
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    // 4. Photorealistic Architectural Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, lightPreset === 'daylight' ? 1.5 : 1.1);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 3.2);
    sunLight.position.set(4.5, 6.5, 5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.bias = -0.0001;
    sunLight.shadow.radius = 2.5; // Soft natural shadow edges
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 25;
    sunLight.shadow.camera.left = -4;
    sunLight.shadow.camera.right = 4;
    sunLight.shadow.camera.top = 4;
    sunLight.shadow.camera.bottom = -4;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
    fillLight.position.set(-5, 3.5, 4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 0.9);
    rimLight.position.set(0, -4, -5);
    scene.add(rimLight);

    // Warm Interior Ceiling Downlight for Room Decor
    const roomDownlight = new THREE.SpotLight(0xfef3c7, 3.0, 8, Math.PI / 3, 0.5, 1.2);
    roomDownlight.position.set(0.6, 2.4, 1.5);
    roomDownlight.target.position.set(0.6, 0, 1.2);
    scene.add(roomDownlight);
    scene.add(roomDownlight.target);

    // Model group & dimensions group
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    const dimGroup = new THREE.Group();
    scene.add(dimGroup);
    dimensionsGroupRef.current = dimGroup;

    // Contact shadow plane on ground
    const shadowGeo = new THREE.PlaneGeometry(6, 6);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.45 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.2;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // 5. Unity Transform Controls & Gizmo
    const transformControls = new TransformControls(camera, renderer.domElement);
    transformControls.size = 0.8;
    transformControls.setMode(transformMode);
    transformControls.setSpace(transformSpace);
    if (gridSnapMm > 0) {
      transformControls.setTranslationSnap(gridSnapMm * 0.001);
      transformControls.setRotationSnap(THREE.MathUtils.degToRad(15));
    }
    const tcHelper = (transformControls as any).getHelper ? (transformControls as any).getHelper() : transformControls;
    scene.add(tcHelper);
    transformControlsRef.current = transformControls;

    transformControls.addEventListener('dragging-changed', (event: any) => {
      isGizmoDraggingRef.current = event.value;
      if (!event.value) {
        handleCommitGizmoTransform();
      }
    });

    transformControls.addEventListener('change', () => {
      handleGizmoTransform();
    });

    // Selection highlight helper
    const selectionBox = new THREE.BoxHelper(new THREE.Mesh(), 0xf59e0b);
    selectionBox.visible = false;
    scene.add(selectionBox);
    selectionBoxRef.current = selectionBox;

    // Ruler 3D Group
    const rulerGroup = new THREE.Group();
    scene.add(rulerGroup);
    rulerGroupRef.current = rulerGroup;

    // Imported 3D Models Group (Blender & Unity GLTF/OBJ)
    const importedGroup = new THREE.Group();
    scene.add(importedGroup);
    importedGroupRef.current = importedGroup;

    rebuildModel();

    // 6. Animation & Projection Render Loop
    let animId: number;
    const renderLoop = () => {
      // Defensive check: ensure attached object is still part of the scene graph
      if (transformControlsRef.current?.object) {
        if (!transformControlsRef.current.object.parent) {
          transformControlsRef.current.detach();
          if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
        }
      }

      // Auto-rotation turntable
      if (isAutoRotatingRef.current) {
        rotationRef.current.y += 0.006;
      }

      // Smooth camera spherical orbit (full 360° horizontal and wide vertical elevation)
      const r = distanceRef.current;
      const phi = Math.max(0.05, Math.min(Math.PI - 0.05, Math.PI / 2 - rotationRef.current.x));
      const theta = rotationRef.current.y;

      const targetX = panOffsetRef.current.x;
      const targetY = panOffsetRef.current.y;

      camera.position.x = targetX + r * Math.sin(phi) * Math.sin(theta);
      camera.position.y = targetY + r * Math.cos(phi);
      camera.position.z = r * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(targetX, targetY, 0);

      renderer.render(scene, camera);

      // Project 3D Piece Anchors to 2D Screen Coordinates for Annotations
      if (container && (show3DDimensions || explodeProgress > 0.1)) {
        const cw = container.clientWidth;
        const ch = container.clientHeight;
        const projected: Array<{ id: string; text: string; x: number; y: number; type: string }> = [];

        // Global Dimensions chips (Width & Height)
        if (show3DDimensions && explodeProgress < 0.25) {
          const W = design.overallWidthMm * 0.001;
          const H = design.overallHeightMm * 0.001;

          // Width Chip
          const wV = new THREE.Vector3(0, H / 2 + 0.22, 0).project(camera);
          if (wV.z < 1) {
            projected.push({
              id: 'dim_width',
              text: `العرض: ${design.overallWidthMm} مم`,
              x: (wV.x * 0.5 + 0.5) * cw,
              y: (-wV.y * 0.5 + 0.5) * ch,
              type: 'global_dim',
            });
          }

          // Height Chip
          const hV = new THREE.Vector3(W / 2 + 0.22, 0, 0).project(camera);
          if (hV.z < 1) {
            projected.push({
              id: 'dim_height',
              text: `الارتفاع: ${design.overallHeightMm} مم`,
              x: (hV.x * 0.5 + 0.5) * cw,
              y: (-hV.y * 0.5 + 0.5) * ch,
              type: 'global_dim',
            });
          }
        }

        // Exploded Piece Callouts
        if (explodeProgress > 0.15) {
          pieceWorldAnchorsRef.current.forEach(item => {
            const v = item.worldPos.clone().project(camera);
            if (v.z < 1) {
              projected.push({
                id: item.id,
                text: `${item.nameAr}: ${item.dimensionText}`,
                x: (v.x * 0.5 + 0.5) * cw,
                y: (-v.y * 0.5 + 0.5) * ch,
                type: item.type,
              });
            }
          });
        }

        setScreenAnnotations(projected);
      } else {
        setScreenAnnotations([]);
      }

      animId = requestAnimationFrame(renderLoop);
    };

    animId = requestAnimationFrame(renderLoop);

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(entry.contentRect.width, 100);
        const nh = Math.max(entry.contentRect.height, 100);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      try {
        transformControls.detach();
      } catch (e) {
        // ignore
      }
      transformControls.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [design.id, lightPreset]);

  // Update Ruler 3D markers and line
  useEffect(() => {
    if (!rulerGroupRef.current) return;
    const rGroup = rulerGroupRef.current;
    while (rGroup.children.length > 0) {
      const c = rGroup.children[0];
      rGroup.remove(c);
      if ((c as any).geometry) (c as any).geometry.dispose();
    }

    if (!isRulerActive) return;

    if (rulerPoints.length === 1) {
      const p1 = rulerPoints[0];
      const mGeo = new THREE.SphereGeometry(0.02, 16, 16);
      const mMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const mMesh = new THREE.Mesh(mGeo, mMat);
      mMesh.position.copy(p1);
      rGroup.add(mMesh);

      // Marker ring
      const ringGeo = new THREE.RingGeometry(0.025, 0.035, 32);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(p1);
      rGroup.add(ring);
    } else if (rulerPoints.length >= 2) {
      const p1 = rulerPoints[0];
      const p2 = rulerPoints[1];

      // Point A marker (Gold)
      const m1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b })
      );
      m1.position.copy(p1);
      rGroup.add(m1);

      // Point B marker (Cyan)
      const m2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      m2.position.copy(p2);
      rGroup.add(m2);

      // Dashed Line
      const lineGeo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const lineMat = new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.04, gapSize: 0.02 });
      const line = new THREE.Line(lineGeo, lineMat);
      line.computeLineDistances();
      rGroup.add(line);

      // Midpoint 3D text badge
      const distM = p1.distanceTo(p2);
      const distCm = distM * 100;
      const distMm = distM * 1000;
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      mid.y += 0.06;

      const sprite = createTextSprite(
        `${distCm.toFixed(1)} سم (${distMm.toFixed(0)} مم)`,
        'rgba(15, 23, 42, 0.95)',
        '#38bdf8',
        30
      );
      sprite.position.copy(mid);
      rGroup.add(sprite);
    }
  }, [rulerPoints, isRulerActive]);

  // Update Imported 3D Models in scene
  useEffect(() => {
    if (!importedGroupRef.current) return;
    const group = importedGroupRef.current;
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }

    importedModels.forEach((m) => {
      const root = m.object3D;
      root.scale.setScalar(m.transform.scale);
      root.position.set(
        m.transform.positionCm.x * 0.01,
        m.transform.positionCm.y * 0.01,
        m.transform.positionCm.z * 0.01
      );
      root.rotation.set(
        THREE.MathUtils.degToRad(m.transform.rotationDeg.x),
        THREE.MathUtils.degToRad(m.transform.rotationDeg.y),
        THREE.MathUtils.degToRad(m.transform.rotationDeg.z)
      );
      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material) {
            const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.Material;
            (mat as any).wireframe = m.transform.wireframe;
            mat.transparent = m.transform.opacity < 1.0;
            mat.opacity = m.transform.opacity;
          }
        }
      });
      group.add(root);
    });
  }, [importedModels]);

  // Sync TransformControls mode, space, and snap
  useEffect(() => {
    if (transformControlsRef.current) {
      transformControlsRef.current.setMode(transformMode);
      transformControlsRef.current.setSpace(transformSpace);
      if (gridSnapMm > 0) {
        transformControlsRef.current.setTranslationSnap(gridSnapMm * 0.001);
        transformControlsRef.current.setRotationSnap(THREE.MathUtils.degToRad(15));
      } else {
        transformControlsRef.current.setTranslationSnap(null);
        transformControlsRef.current.setRotationSnap(null);
      }
    }
  }, [transformMode, transformSpace, gridSnapMm]);

  // Transform change listener from gizmo while dragging
  const handleGizmoTransform = () => {
    const tc = transformControlsRef.current;
    if (!tc || !tc.object) return;
    if (selectionBoxRef.current && tc.object) {
      selectionBoxRef.current.setFromObject(tc.object);
    }
  };

  // Commit transform changes to design once user finishes dragging the gizmo
  const handleCommitGizmoTransform = () => {
    const tc = transformControlsRef.current;
    if (!tc || !tc.object) return;
    const obj = tc.object;
    const curDesign = designRef.current;
    const scale = 0.001;

    if (obj.userData?.type === 'mullion' && obj.userData?.mullionId) {
      const mulId = obj.userData.mullionId;
      const mul = curDesign.mullions.find(m => m.id === mulId);
      if (mul) {
        let newPos = mul.positionMm;
        if (mul.orientation === 'horizontal') {
          newPos = Math.round(obj.position.y / scale);
        } else {
          newPos = Math.round((obj.position.x - (-curDesign.overallWidthMm * scale / 2 + spec.frameWidth * scale)) / scale);
        }
        if (gridSnapMm > 0) {
          newPos = Math.round(newPos / gridSnapMm) * gridSnapMm;
        }
        const maxLimit = (mul.orientation === 'horizontal' ? curDesign.overallHeightMm : curDesign.overallWidthMm) - spec.frameWidth - 60;
        const clamped = Math.max(spec.frameWidth + 60, Math.min(maxLimit, newPos));

        const updated = curDesign.mullions.map(m => m.id === mulId ? { ...m, positionMm: clamped } : m);
        onUpdateDesignRef.current?.({
          ...curDesign,
          mullions: updated,
          updatedAt: new Date().toISOString(),
        });
      }
    } else if (obj.userData?.type === 'sash' && obj.userData?.sashId) {
      const sashId = obj.userData.sashId;
      if (transformMode === 'rotate') {
        const deg = Math.round(THREE.MathUtils.radToDeg(obj.rotation.y));
        const updated = curDesign.sashes.map(s => s.id === sashId ? { ...s, openAngle: deg, isOpen: Math.abs(deg) > 5 } : s);
        onUpdateDesignRef.current?.({
          ...curDesign,
          sashes: updated,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    if (selectionBoxRef.current && tc.object) {
      selectionBoxRef.current.setFromObject(tc.object);
    }
  };

  // Keyboard Shortcuts for Unity Mode (W, E, R, Del, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;

      if (e.key.toLowerCase() === 'w') {
        setTransformMode('translate');
      } else if (e.key.toLowerCase() === 'e') {
        setTransformMode('rotate');
      } else if (e.key.toLowerCase() === 'r') {
        setTransformMode('scale');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const curSel = selectedPartRef.current;
        const curDes = designRef.current;
        if (curSel) {
          transformControlsRef.current?.detach();
          if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
          setSelectedPart(null);

          if (curSel.type === 'mullion') {
            onUpdateDesignRef.current?.({
              ...curDes,
              mullions: curDes.mullions.filter(m => m.id !== curSel.id),
              updatedAt: new Date().toISOString(),
            });
          } else if (curSel.type === 'sash' && curDes.sashes.length > 1) {
            onUpdateDesignRef.current?.({
              ...curDes,
              sashes: curDes.sashes.filter(s => s.id !== curSel.id),
              updatedAt: new Date().toISOString(),
            });
          }
        }
      } else if (e.key === 'Escape') {
        transformControlsRef.current?.detach();
        if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
        setSelectedPart(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // High-Precision 4K / 8K Capture
  const handleCaptureUltraHD = (resolution: '4k' | '8k') => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;

    const prevW = renderer.domElement.width;
    const prevH = renderer.domElement.height;
    const targetW = resolution === '8k' ? 7680 : 3840;
    const targetH = resolution === '8k' ? 4320 : 2160;

    // Temporarily hide gizmo and outline during snapshot
    if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
    if (transformControlsRef.current) transformControlsRef.current.detach();

    renderer.setSize(targetW, targetH, false);
    camera.aspect = targetW / targetH;
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png', 1.0);

    // Restore viewport size
    renderer.setSize(prevW, prevH, false);
    camera.aspect = prevW / prevH;
    camera.updateProjectionMatrix();

    if (selectedPart && selectionBoxRef.current) {
      selectionBoxRef.current.visible = true;
    }

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${design.nameAr || 'Render'}_${resolution.toUpperCase()}_UltraPrecision.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // ----------------------------------------------------
  // Interactive Unified Pointer & Multi-Touch Handlers (360° Orbit, Pinch Zoom, Pan & Ruler)
  // ----------------------------------------------------
  const handlePointerDown = (e: React.PointerEvent) => {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch (err) {}
    clickStartPosRef.current = { x: e.clientX, y: e.clientY };
    prevMouseRef.current = { x: e.clientX, y: e.clientY };

    // Check if Ruler is active
    if (isRulerActive && rendererRef.current && cameraRef.current && modelGroupRef.current) {
      const rect = rendererRef.current.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cameraRef.current);
      const intersects = raycaster.intersectObjects(modelGroupRef.current.children, true);
      if (intersects.length > 0) {
        const hitPoint = intersects[0].point;
        if (rulerPoints.length === 0 || rulerPoints.length >= 2) {
          setRulerPoints([hitPoint]);
          setRulerMeasurement(null);
        } else {
          const p1 = rulerPoints[0];
          const p2 = hitPoint;
          setRulerPoints([p1, p2]);
          const distM = p1.distanceTo(p2);
          const distCm = distM * 100;
          const distMm = distM * 1000;
          const wholeCm = Math.floor(distCm);
          const fractionMm = Math.round((distCm - wholeCm) * 10);
          const fracText = fractionMm > 0 ? `${wholeCm} سم و ${fractionMm}/10` : `${wholeCm} سم`;
          setRulerMeasurement({
            distCm,
            distMm,
            fracText,
            wholeCm,
            fractionMm,
          });
        }
        return;
      }
    }

    if (isGizmoDraggingRef.current) return;

    if (activePointersRef.current.size === 1) {
      if (e.button === 2 || e.button === 1 || e.shiftKey) {
        isPanningRef.current = true;
      } else {
        isDraggingRef.current = true;
      }
    } else if (activePointersRef.current.size === 2) {
      isDraggingRef.current = false;
      isPanningRef.current = false;
      const pts = Array.from(activePointersRef.current.values());
      initialPinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      initialDistanceRef.current = distanceRef.current;
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (isGizmoDraggingRef.current) return;

    if (activePointersRef.current.size === 1) {
      const deltaX = e.clientX - prevMouseRef.current.x;
      const deltaY = e.clientY - prevMouseRef.current.y;
      prevMouseRef.current = { x: e.clientX, y: e.clientY };

      if (isDraggingRef.current) {
        // Full 360° horizontal rotation and wide vertical elevation
        rotationRef.current.y -= deltaX * 0.008;
        rotationRef.current.x = Math.max(-1.45, Math.min(1.45, rotationRef.current.x + deltaY * 0.008));
      } else if (isPanningRef.current) {
        panOffsetRef.current.x -= deltaX * 0.003;
        panOffsetRef.current.y += deltaY * 0.003;
      }
    } else if (activePointersRef.current.size === 2 && initialPinchDistRef.current) {
      // 2-Finger pinch zoom and 2-finger pan on touch devices
      const pts = Array.from(activePointersRef.current.values());
      const currentDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = initialPinchDistRef.current / Math.max(currentDist, 1);
      distanceRef.current = Math.max(1.1, Math.min(8.5, initialDistanceRef.current * ratio));
      setZoomDistance(distanceRef.current);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (err) {}

    if (activePointersRef.current.size < 2) {
      initialPinchDistRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      isDraggingRef.current = false;
      isPanningRef.current = false;
    }

    // If Unity Engine is disabled or in Ruler mode, skip gizmo selection
    if (!isUnityEngineActive || isRulerActive) return;

    // Check if it was a clean click (not dragging orbit)
    const dist = Math.hypot(e.clientX - clickStartPosRef.current.x, e.clientY - clickStartPosRef.current.y);
    if (dist < 8 && !isGizmoDraggingRef.current && rendererRef.current && cameraRef.current && modelGroupRef.current) {
      const rect = rendererRef.current.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, cameraRef.current);
      const intersects = raycaster.intersectObjects(modelGroupRef.current.children, true);

      if (intersects.length > 0) {
        let target: THREE.Object3D | null = intersects[0].object;
        while (target && !target.userData?.id && target.parent && target.parent !== modelGroupRef.current) {
          target = target.parent;
        }

        if (target && target.parent && target.userData?.id) {
          const item: SelectedPartItem = {
            id: target.userData.id,
            type: target.userData.type || 'frame',
            nameAr: target.userData.nameAr || 'عنصر محدد',
            dimensionsMm: target.userData.dimensionsMm,
          };
          setSelectedPart(item);

          if (transformControlsRef.current) {
            try {
              transformControlsRef.current.attach(target);
            } catch (err) {
              transformControlsRef.current.detach();
            }
          }
          if (selectionBoxRef.current) {
            selectionBoxRef.current.setFromObject(target);
            selectionBoxRef.current.visible = true;
          }
          return;
        }
      }

      // Background click: deselect
      setSelectedPart(null);
      if (transformControlsRef.current) {
        try {
          transformControlsRef.current.detach();
        } catch (err) {
          // ignore
        }
      }
      if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
    }
  };

  const handleToggleUnityEngine = () => {
    const next = !isUnityEngineActive;
    setIsUnityEngineActive(next);
    setShowUnityPanel(next);
    if (!next) {
      if (transformControlsRef.current) {
        try {
          transformControlsRef.current.detach();
          transformControlsRef.current.enabled = false;
          if ((transformControlsRef.current as any).getHelper) {
            (transformControlsRef.current as any).getHelper().visible = false;
          }
        } catch (e) {}
      }
      if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
      setSelectedPart(null);
    } else {
      if (transformControlsRef.current) {
        transformControlsRef.current.enabled = true;
        if ((transformControlsRef.current as any).getHelper) {
          (transformControlsRef.current as any).getHelper().visible = true;
        }
      }
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    distanceRef.current = Math.max(1.1, Math.min(8.5, distanceRef.current + e.deltaY * 0.003));
    setZoomDistance(distanceRef.current);
  };

  const handleSelectPartFromPanel = (part: SelectedPartItem | null) => {
    setSelectedPart(part);
    if (!part) {
      if (transformControlsRef.current) {
        try {
          transformControlsRef.current.detach();
        } catch (e) {
          // ignore
        }
      }
      if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
      return;
    }

    if (modelGroupRef.current) {
      let targetObj: THREE.Object3D | null = null;
      modelGroupRef.current.traverse((child) => {
        if (child.userData?.id === part.id || child.userData?.mullionId === part.id || child.userData?.sashId === part.id) {
          if (!targetObj || child.userData?.id === part.id) {
            targetObj = child;
          }
        }
      });

      if (targetObj && (targetObj as THREE.Object3D).parent && transformControlsRef.current) {
        try {
          transformControlsRef.current.attach(targetObj);
          if (selectionBoxRef.current) {
            selectionBoxRef.current.setFromObject(targetObj);
            selectionBoxRef.current.visible = true;
          }
        } catch (e) {
          transformControlsRef.current.detach();
          if (selectionBoxRef.current) selectionBoxRef.current.visible = false;
        }
      }
    }
  };

  // ----------------------------------------------------
  // Camera Presets
  // ----------------------------------------------------
  const handleSetPresetView = (view: 'front' | 'back' | 'perspective' | 'side' | 'top' | 'iso') => {
    panOffsetRef.current = { x: 0, y: 0 };
    switch (view) {
      case 'front':
        rotationRef.current = { x: 0, y: 0 };
        distanceRef.current = 3.2;
        break;
      case 'back':
        rotationRef.current = { x: 0, y: Math.PI };
        distanceRef.current = 3.2;
        break;
      case 'perspective':
      case 'iso':
        rotationRef.current = { x: 0.35, y: -Math.PI / 4 };
        distanceRef.current = 3.5;
        break;
      case 'side':
        rotationRef.current = { x: 0, y: Math.PI / 2 };
        distanceRef.current = 3.5;
        break;
      case 'top':
        rotationRef.current = { x: 1.45, y: 0 };
        distanceRef.current = 4.0;
        break;
    }
    setZoomDistance(distanceRef.current);
  };

  const handleFitCenterView = () => {
    panOffsetRef.current = { x: 0, y: 0 };
    rotationRef.current = { x: 0.15, y: -0.3 };
    const maxDim = Math.max(design.overallWidthMm, design.overallHeightMm) * 0.001;
    distanceRef.current = Math.max(2.0, maxDim * 2.2);
    setZoomDistance(distanceRef.current);
  };

  // High-Resolution 4K Snapshot Export
  const handleTakeSnapshot = () => {
    if (!rendererRef.current) return;
    setIsRendering(true);
    setTimeout(() => {
      const dataUrl = rendererRef.current!.domElement.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `3D_Photorealistic_${design.nameAr.replace(/\s+/g, '_')}_HD.png`;
      a.click();
      setIsRendering(false);
    }, 150);
  };

  // Camera Perspective Glide
  const handleSetPerspective = (mode: 'interior' | 'exterior' | 'orbit') => {
    setCameraPerspective(mode);
    if (mode === 'interior') {
      // Look from inside the decorated room looking towards window and garden
      rotationRef.current = { x: 0.08, y: -0.32 };
      panOffsetRef.current = { x: 0.18, y: 0.1 };
      distanceRef.current = 2.3;
    } else if (mode === 'exterior') {
      // Look from garden towards the exterior villa facade
      rotationRef.current = { x: 0.12, y: 2.85 };
      panOffsetRef.current = { x: -0.15, y: 0.12 };
      distanceRef.current = 3.6;
    } else {
      // Free orbit
      rotationRef.current = { x: 0.22, y: -0.45 };
      panOffsetRef.current = { x: 0, y: 0 };
      distanceRef.current = 3.4;
    }
    setZoomDistance(distanceRef.current);
  };

  // High-Definition Automated Cinematic Video Generator (Blender & Adeko style)
  const handleGenerateCinematicVideo = async () => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
    const canvas = rendererRef.current.domElement;

    // Detect browser supported MIME types across Desktop & Mobile
    const candidateMimes = [
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4;codecs=avc1',
      'video/mp4',
    ];
    let selectedMime = '';
    if (typeof MediaRecorder !== 'undefined') {
      for (const m of candidateMimes) {
        if (MediaRecorder.isTypeSupported(m)) {
          selectedMime = m;
          break;
        }
      }
    }

    try {
      setIsVideoRecording(true);
      setVideoProgress(0);

      const initialRot = { ...rotationRef.current };
      const initialDist = distanceRef.current;
      const initialPan = { ...panOffsetRef.current };

      const stream = (canvas as any).captureStream ? (canvas as any).captureStream(30) : (canvas as any).mozCaptureStream(30);
      const recorder = selectedMime 
        ? new MediaRecorder(stream, { mimeType: selectedMime, videoBitsPerSecond: 4500000 })
        : new MediaRecorder(stream);

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const finalType = selectedMime || (chunks[0]?.type) || 'video/webm';
        const blob = new Blob(chunks, { type: finalType });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setGeneratedVideoUrl(url);
          setShowVideoModal(true);

          // Try automatic download trigger
          try {
            const ext = finalType.includes('mp4') ? 'mp4' : 'webm';
            const a = document.createElement('a');
            a.href = url;
            a.download = `3D_Cinematic_${design.nameAr.replace(/\s+/g, '_')}.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          } catch (e) {
            console.warn('Auto download error:', e);
          }
        } else {
          alert('تعذر استخراج بيانات الفيديو من بطاقة الرسوميات. يرجى تجربة متصفح يدعم WebM/MP4.');
        }

        setIsVideoRecording(false);

        // Restore camera state
        rotationRef.current = initialRot;
        distanceRef.current = initialDist;
        panOffsetRef.current = initialPan;
      };

      // Emit data in chunks every 150ms
      recorder.start(150);

      const totalFrames = 180; // 6 seconds at 30 fps
      let currentFrame = 0;

      const step = () => {
        currentFrame++;
        const p = currentFrame / totalFrames;
        setVideoProgress(Math.round(p * 100));

        // Smooth 360 degree turntable with dynamic elevation and zoom
        const angle = -0.32 + p * Math.PI * 2;
        rotationRef.current = {
          x: 0.16 + Math.sin(p * Math.PI * 2) * 0.1,
          y: angle,
        };
        distanceRef.current = 3.5 + Math.sin(p * Math.PI) * 0.35;

        // Force explicit render to the canvas so captureStream receives each rendered frame!
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          const cam = cameraRef.current;
          const r = distanceRef.current;
          const phi = Math.max(0.08, Math.min(Math.PI - 0.08, Math.PI / 2 - rotationRef.current.x));
          const theta = rotationRef.current.y;
          cam.position.x = panOffsetRef.current.x + r * Math.sin(phi) * Math.sin(theta);
          cam.position.y = panOffsetRef.current.y + r * Math.cos(phi);
          cam.position.z = r * Math.sin(phi) * Math.cos(theta);
          cam.lookAt(panOffsetRef.current.x, panOffsetRef.current.y, 0);
          rendererRef.current.render(sceneRef.current, cam);
        }

        if (currentFrame < totalFrames) {
          requestAnimationFrame(step);
        } else {
          setTimeout(() => {
            try {
              if (recorder.state !== 'inactive') {
                recorder.stop();
              }
            } catch (e) {
              console.error(e);
            }
          }, 300);
        }
      };

      requestAnimationFrame(step);
    } catch (err) {
      console.error('Video generation error:', err);
      alert('ميزة تسجيل الفيديو تتطلب دعم متصفح لـ MediaRecorder');
      setIsVideoRecording(false);
    }
  };

  return (
    <div className="relative flex flex-col h-full w-full bg-slate-950 overflow-hidden border border-slate-800 rounded-xl select-none">
      {/* 3D Top Controls Bar */}
      <div className={`flex items-center justify-between ${compact ? 'px-2 py-1.5' : 'px-3.5 py-2'} bg-slate-900/95 backdrop-blur border-b border-slate-800 z-10 text-xs shrink-0 overflow-x-auto min-w-0`}>
        <div className="flex items-center gap-2 shrink-0">
          {/* Finish Selector */}
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded border border-slate-800">
            <span className="text-slate-400 font-medium text-[11px] whitespace-nowrap">الخامة:</span>
            <select
              value={finish}
              onChange={(e) => setFinish(e.target.value as ProfileFinish)}
              className="bg-transparent text-amber-300 font-bold focus:outline-none text-[11px] cursor-pointer"
            >
              <option value="alu_white" className="bg-slate-900 text-white">أبيض بودرة (Powder White)</option>
              <option value="alu_black_matte" className="bg-slate-900 text-white">أسود شانتيه مطفي (Matte Black)</option>
              <option value="alu_silver_anodized" className="bg-slate-900 text-white">فضي أنودايز (Anodized Silver)</option>
              <option value="alu_bronze" className="bg-slate-900 text-white">برونزي غامق (Dark Bronze)</option>
              <option value="alu_champagne" className="bg-slate-900 text-white">شامبين فاخر (Champagne)</option>
              <option value="wood_oak" className="bg-slate-900 text-white">خشب بلوط طبيعي (Oak Wood)</option>
              <option value="wood_walnut" className="bg-slate-900 text-white">خشب جوز ملكي (Walnut)</option>
              <option value="wood_mahogany" className="bg-slate-900 text-white">خشب ماغوجني أحمر (Mahogany)</option>
            </select>
          </div>

          {/* Ultra-Realistic Render Toggle */}
          <button
            onClick={() => setIsUltraRealistic(!isUltraRealistic)}
            title="تحويل النموذج إلى خامات واقعية سينمائية فائقة الدقة (PBR Materials)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded font-bold transition text-[11px] whitespace-nowrap ${isUltraRealistic ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isUltraRealistic ? 'واقعي فائق HD' : 'نموذج عادي'}</span>
          </button>

          {/* Animated Exploded View Disassembly / Assembly Single Toggle Button */}
          <button
            onClick={handleToggleExplode}
            title="تفكيك أو تجميع النموذج بشكل حركي (يعمل تشغيل وإطفاء من نفس الزر)"
            className={`flex items-center gap-1.5 px-3 py-1 rounded font-bold transition text-[11px] whitespace-nowrap ${
              isExploded || explodeProgress > 0.05
                ? 'bg-cyan-500 text-slate-950 shadow ring-1 ring-cyan-300'
                : 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-cyan-500/30'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{isExploded || explodeProgress > 0.05 ? 'تجميع النموذج (إعادة التركيب)' : 'تفكيك حركي (Explode)'}</span>
          </button>

          {/* 3D Dimensions Toggle */}
          <button
            onClick={() => setShow3DDimensions(!show3DDimensions)}
            title="إظهار/إخفاء خطوط القياسات والأبعاد في المشهد ثلاثي الأبعاد"
            className={`flex items-center gap-1 px-2 py-1 rounded font-semibold transition text-[11px] whitespace-nowrap ${show3DDimensions ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800 text-slate-400 hover:text-slate-200'}`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>قياسات 3D</span>
          </button>

          {/* Open/Close Animation Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded font-bold transition text-[11px] whitespace-nowrap ${isOpen ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-amber-400'}`}
          >
            <Play className={`w-3 h-3 ${isOpen ? 'fill-slate-950' : ''}`} />
            <span>{isOpen ? 'إغلاق' : 'محاكاة الفتح'}</span>
          </button>

          {/* Architectural Environment Switch (Villa & Room with Decor & Garden) */}
          <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded border border-slate-800">
            <button
              onClick={() => {
                const nextEnv = viewEnvironment === 'architectural_room' ? 'studio' : 'architectural_room';
                setViewEnvironment(nextEnv);
                if (nextEnv === 'architectural_room') setShowWall(true);
              }}
              title="وضع الشباك أو الباب في نموذج غرفة جاهزة مع البيت والحديقة والديكور الداخلي"
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold transition text-[11px] whitespace-nowrap ${viewEnvironment === 'architectural_room' ? 'bg-emerald-600 text-white shadow-md ring-1 ring-emerald-400/50' : 'bg-slate-800/80 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30'}`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>{viewEnvironment === 'architectural_room' ? 'نموذج الغرفة والحديقة (مُفعّل) ✓' : 'وضع في غرفة مع البيت والحديقة'}</span>
            </button>
          </div>

          {/* Quick Perspective Views when in Villa Room Environment */}
          {viewEnvironment === 'architectural_room' && (
            <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-800 text-[10px]">
              <button
                onClick={() => handleSetPerspective('interior')}
                title="عرض التصميم من داخل الغرفة مع الأريكة والديكور"
                className={`flex items-center gap-1 px-2 py-1 rounded transition font-medium ${cameraPerspective === 'interior' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Home className="w-3 h-3 text-amber-400" />
                <span>من داخل الغرفة</span>
              </button>
              <button
                onClick={() => handleSetPerspective('exterior')}
                title="عرض التصميم من حديقة البيت والممشى الحجري"
                className={`flex items-center gap-1 px-2 py-1 rounded transition font-medium ${cameraPerspective === 'exterior' ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Trees className="w-3 h-3 text-emerald-400" />
                <span>من حديقة البيت</span>
              </button>
              <button
                onClick={() => handleSetPerspective('orbit')}
                title="تجوال حر 360°"
                className={`flex items-center gap-1 px-2 py-1 rounded transition font-medium ${cameraPerspective === 'orbit' ? 'bg-cyan-500/20 text-cyan-300 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Compass className="w-3 h-3 text-cyan-400" />
                <span>360° حر</span>
              </button>
            </div>
          )}

          {/* HD Cinematic Video Generation (Adeko / Blender) */}
          <button
            onClick={handleGenerateCinematicVideo}
            disabled={isVideoRecording}
            title="توليد فيديو سينمائي تلقائي بدقة عالية مثل بلندر وأديكو"
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold transition shadow text-[11px] whitespace-nowrap disabled:opacity-50"
          >
            <Video className="w-3.5 h-3.5" />
            <span>{isVideoRecording ? 'جاري التصيير...' : 'فيديو سينمائي HD'}</span>
          </button>

          {/* 3D Ruler Toggle Button */}
          <button
            onClick={() => {
              setIsRulerActive(!isRulerActive);
              if (isRulerActive) {
                setRulerPoints([]);
                setRulerMeasurement(null);
              }
            }}
            title="مسطرة القياس ثلاثية الأبعاد التفاعلية من نقطة لنقطة بالسنتيمتر وأجزائه"
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold transition text-[11px] whitespace-nowrap ${
              isRulerActive
                ? 'bg-cyan-500 text-slate-950 shadow-md ring-1 ring-cyan-300'
                : 'bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-cyan-500/30'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>{isRulerActive ? 'المسطرة (نشطة) ✓' : 'مسطرة القياس (cm)'}</span>
          </button>

          {/* Custom Material Textures (Blender & Adeko) */}
          <button
            onClick={() => setIsMaterialModalOpen(true)}
            title="استيراد وتخصيص الخامات والصبغات ونقشات الخشب والألومنيوم مثل بلندر وأديكو"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 transition text-[11px] whitespace-nowrap"
          >
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">الصبغات والخامات</span>
          </button>

          {/* Insert Window/Door Cavity */}
          <button
            onClick={() => setIsInsertModalOpen(true)}
            title="إدراج شباك أو باب داخل تجويف الهيكل مع خيار التناسب أو الحجم الثابت"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 transition text-[11px] whitespace-nowrap"
          >
            <DoorOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">إدراج شباك/باب</span>
          </button>

          {/* Import 3D Models (Blender / Unity) */}
          <button
            onClick={() => setIsImport3DModalOpen(true)}
            title="استيراد وتنقيح ملفات ثلاثية الأبعاد (GLB / GLTF / OBJ) من بلندر ويونتي"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700 transition text-[11px] whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">استيراد 3D</span>
          </button>

          {/* Unity Engine Inspector & Hierarchy Toggle */}
          <button
            onClick={handleToggleUnityEngine}
            title="تشغيل أو إيقاف محرك Unity والأجزاء والـ Gizmo"
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold transition text-[11px] whitespace-nowrap ${
              isUnityEngineActive && showUnityPanel
                ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-400'
                : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 border border-slate-700'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>{isUnityEngineActive && showUnityPanel ? 'محرك Unity (مُفعّل) ✓' : 'محرك Unity (مُعطّل)'}</span>
          </button>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Toggle Unity Gizmo Navigation Widget */}
          <button
            onClick={() => setShowUnityGizmo(!showUnityGizmo)}
            title={showUnityGizmo ? 'إخفاء مكعب توجيه Unity Gizmo' : 'إظهار مكعب توجيه Unity Gizmo'}
            className={`p-1.5 rounded transition ${showUnityGizmo ? 'bg-slate-800 text-cyan-400 border border-cyan-500/30' : 'text-slate-500 hover:bg-slate-800'}`}
          >
            <Compass className="w-3.5 h-3.5" />
          </button>

          {/* Hide/Show Instructional Messages and Dimensions Toggle */}
          <button
            onClick={() => setShowOverlays(!showOverlays)}
            title="إخفاء أو إظهار الرسائل التوضيحية وبطاقات القياسات لتقديم نظيف"
            className={`flex items-center gap-1 px-2 py-1 rounded transition text-[11px] whitespace-nowrap ${showOverlays ? 'bg-slate-800 text-cyan-400' : 'bg-slate-950 text-slate-500 hover:bg-slate-800'}`}
          >
            {showOverlays ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{showOverlays ? 'إخفاء الرسائل' : 'إظهار الرسائل'}</span>
          </button>

          {/* Auto-Rotate Turntable Button */}
          <button
            onClick={() => setIsAutoRotating(!isAutoRotating)}
            title="تشغيل/إيقاف التدوير التلقائي المستمر 360°"
            className={`p-1.5 rounded transition ${isAutoRotating ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:text-white'}`}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>

          {/* Preset Camera Views & Navigation */}
          <div className="hidden lg:flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-800 text-[10px]">
            <button 
              onClick={() => handleSetPresetView('front')}
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-300"
              title="منظور أمامي"
            >
              أمامي
            </button>
            <button 
              onClick={() => handleSetPresetView('back')}
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-300"
              title="منظور خلفي"
            >
              خلفي
            </button>
            <button 
              onClick={() => handleSetPresetView('iso')}
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-amber-400 font-bold"
              title="منظور متساوي القياس 3D (Isometric)"
            >
              ISO 3D
            </button>
            <button 
              onClick={() => handleSetPresetView('side')}
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-300"
              title="منظور جانبي"
            >
              جانبي
            </button>
            <button 
              onClick={() => handleSetPresetView('top')}
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-300"
              title="منظور علوي"
            >
              علوي
            </button>
            <button 
              onClick={handleFitCenterView}
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-cyan-400 font-bold"
              title="توسيط وملاءمة المنظور مع حجم النموذج"
            >
              توسيط
            </button>
          </div>

          {/* Zoom Buttons */}
          <button
            onClick={() => {
              distanceRef.current = Math.max(1.2, distanceRef.current - 0.4);
              setZoomDistance(distanceRef.current);
            }}
            title="تقريب الكاميرا"
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              distanceRef.current = Math.min(8.0, distanceRef.current + 0.4);
              setZoomDistance(distanceRef.current);
            }}
            title="إبعاد الكاميرا"
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          {!compact && (
            <>
              {/* Wall Context Toggle */}
              <button
                onClick={() => setShowWall(!showWall)}
                title="إظهار/إخفاء الجدار المعماري المحيط"
                className={`flex items-center gap-1 px-2 py-1 rounded transition text-[11px] ${showWall ? 'bg-slate-800 text-cyan-400' : 'text-slate-500 hover:bg-slate-800'}`}
              >
                {showWall ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">الجدار</span>
              </button>

              {/* HD Snapshot / Render */}
              <button
                onClick={handleTakeSnapshot}
                disabled={isRendering}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow text-[11px]"
                title="التقاط وتنزيل صورة واقعية بجودة فائقة"
              >
                <Camera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isRendering ? 'التقاط...' : 'تصدير HD'}</span>
              </button>
            </>
          )}

          {/* Reset Camera View */}
          <button
            onClick={() => {
              rotationRef.current = { x: 0.18, y: -0.32 };
              panOffsetRef.current = { x: 0, y: 0 };
              distanceRef.current = compact ? 4.2 : 3.4;
              setZoomDistance(distanceRef.current);
            }}
            title="إعادة ضبط الكاميرا"
            className="p-1.5 rounded text-slate-300 hover:bg-slate-800 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Expand to full tab button if in compact mode */}
          {onExpandToFullTab && (
            <button
              onClick={onExpandToFullTab}
              title="تكبير إلى محاكي 3D بالشاشة الكاملة"
              className="p-1.5 rounded text-amber-400 hover:bg-slate-800 transition"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Close preview button if provided */}
          {onClosePreview && (
            <button
              onClick={onClosePreview}
              title="إغلاق المعاينة 3D"
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition text-sm font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 3D Viewport Workspace + Docked Unity Tools */}
      <div className="relative flex-1 flex flex-row w-full h-full min-h-0 overflow-hidden">
        {/* Left/Center 3D Canvas Viewport with Touch & Pointer Support */}
        <div
          ref={mountRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
          style={{ touchAction: 'none' }}
          className="relative flex-1 w-full h-full min-h-0 cursor-grab active:cursor-grabbing overflow-hidden touch-none select-none"
        >
          {/* Unity Viewport Orientation Gizmo (Cube with Front, Top, Side, ISO) */}
          {showUnityGizmo && (
            <div className="absolute top-3 right-3 bg-slate-950/90 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 shadow-2xl flex flex-col items-center gap-1 z-20 text-[9px] font-mono select-none">
              <div className="w-full flex items-center justify-between text-[10px] text-amber-400 font-bold px-1 gap-2 border-b border-slate-800 pb-1">
                <div className="flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Unity Gizmo</span>
                </div>
                <button
                  onClick={() => setShowUnityGizmo(false)}
                  title="إخفاء مكعب التوجيه"
                  className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition text-[11px]"
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <button
                  onClick={() => handleSetPresetView('front')}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-blue-600 hover:text-white text-slate-300 border border-slate-800 transition"
                  title="منظور أمامي (Z-Axis)"
                >
                  Front [Z]
                </button>
                <button
                  onClick={() => handleSetPresetView('top')}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-green-600 hover:text-white text-slate-300 border border-slate-800 transition"
                  title="منظور علوي (Y-Axis)"
                >
                  Top [Y]
                </button>
                <button
                  onClick={() => handleSetPresetView('side')}
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-red-600 hover:text-white text-slate-300 border border-slate-800 transition"
                  title="منظور جانبي (X-Axis)"
                >
                  Right [X]
                </button>
                <button
                  onClick={() => handleSetPresetView('iso')}
                  className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition font-bold"
                  title="منظور حر 3D (ISO)"
                >
                  ISO 3D
                </button>
              </div>
            </div>
          )}

          {/* Quick On-Screen 360° Orbit Navigation Buttons (Ideal for touchscreens & mobile) */}
          <div className="absolute bottom-3 left-3 bg-slate-950/90 backdrop-blur-md p-1 rounded-xl border border-slate-800 shadow-xl flex items-center gap-1 z-20 select-none">
            <button
              onClick={() => { rotationRef.current.y += 0.35; }}
              title="تدوير المنظور يميناً 360°"
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-cyan-400 hover:text-white transition font-bold text-[11px]"
            >
              ↻ يمين
            </button>
            <button
              onClick={() => { rotationRef.current.y -= 0.35; }}
              title="تدوير المنظور يساراً 360°"
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-cyan-400 hover:text-white transition font-bold text-[11px]"
            >
              ↺ يسار
            </button>
            <button
              onClick={() => { rotationRef.current.x = Math.min(1.4, rotationRef.current.x + 0.25); }}
              title="إمالة المنظور للأعلى"
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-white transition font-bold text-[11px]"
            >
              ⬆ أعلى
            </button>
            <button
              onClick={() => { rotationRef.current.x = Math.max(-1.4, rotationRef.current.x - 0.25); }}
              title="إمالة المنظور للأسفل"
              className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-amber-400 hover:text-white transition font-bold text-[11px]"
            >
              ⬇ أسفل
            </button>
          </div>

          {/* Floating Top Info Overlay (clean, without transform helper text) */}
          {showOverlays && (
            <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur-md px-3 py-2 rounded-xl border border-slate-800 text-[11px] text-slate-300 space-y-1 pointer-events-none z-10 shadow-xl">
              <div className="flex items-center gap-1.5 font-bold text-amber-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{compact ? 'معاينة 3D تفاعلية' : 'محاكي ورشة 3D فائق الدقة (Adeko)'}</span>
              </div>
              <div className="text-[10px] text-slate-300 flex items-center gap-2 font-mono">
                <span className="text-white font-bold">{design.overallWidthMm} × {design.overallHeightMm} مم</span>
                <span>•</span>
                <span className="text-cyan-400">{spec.series}</span>
                {viewEnvironment === 'architectural_room' && (
                  <>
                    <span>•</span>
                    <span className="text-emerald-400">فيلا + غرفة ديكور + حديقة</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 3D Interactive Ruler HUD Card */}
          {isRulerActive && (
            <div className="absolute top-16 left-3 bg-slate-900/95 backdrop-blur-md p-3.5 rounded-2xl border border-cyan-500/50 shadow-2xl z-30 max-w-xs w-full text-xs space-y-2.5 animate-in fade-in select-none">
              <div className="flex items-center justify-between font-bold text-cyan-400 border-b border-slate-800 pb-1.5">
                <span className="flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-amber-400" />
                  <span>مسطرة القياس التفاعلية (3D Ruler)</span>
                </span>
                <button
                  onClick={() => {
                    setIsRulerActive(false);
                    setRulerPoints([]);
                    setRulerMeasurement(null);
                  }}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  ✕
                </button>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed">
                {rulerPoints.length === 0 && 'انقر على النقطة الأولى (A) على المجسم لبدء القياس.'}
                {rulerPoints.length === 1 && 'تم تحديد النقطة الأولى! الآن انقر على النقطة الثانية (B).'}
                {rulerPoints.length >= 2 && 'تم القياس بنجاح بين النقطتين A و B:'}
              </p>

              {rulerMeasurement && (
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1.5">
                  <div className="flex justify-between items-baseline">
                    <span className="text-slate-400 text-[11px]">القياس بالسنتيمتر:</span>
                    <span className="font-mono text-cyan-300 font-extrabold text-base">
                      {rulerMeasurement.distCm.toFixed(2)} سم
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline text-[11px]">
                    <span className="text-slate-400">القراءة الكسرية:</span>
                    <span className="font-bold text-amber-400">{rulerMeasurement.fracText}</span>
                  </div>
                  <div className="flex justify-between items-baseline text-[10px] text-slate-500 border-t border-slate-900 pt-1">
                    <span>بالملم:</span>
                    <span className="font-mono text-white font-bold">{rulerMeasurement.distMm.toFixed(1)} مم</span>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => {
                    setRulerPoints([]);
                    setRulerMeasurement(null);
                  }}
                  className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold transition"
                >
                  مسح ونقطة جديدة
                </button>
                <button
                  onClick={() => {
                    setIsRulerActive(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-[11px] font-bold transition"
                >
                  إتمام
                </button>
              </div>
            </div>
          )}

          {/* Video Recording HUD Progress Overlay */}
          {isVideoRecording && (
            <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-6 text-center animate-in fade-in">
              <div className="bg-slate-900 border border-purple-500/50 p-6 rounded-2xl shadow-2xl max-w-sm w-full space-y-4">
                <div className="flex items-center justify-center gap-2 text-purple-400 font-bold text-sm">
                  <Video className="w-5 h-5 animate-pulse" />
                  <span>جاري تصيير فيديو سينمائي 60FPS (مثل بلندر وأديكو)</span>
                </div>
                <div className="w-full bg-slate-950 rounded-full h-3 p-0.5 border border-slate-800">
                  <div 
                    className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-100"
                    style={{ width: `${videoProgress}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>التقدم: {videoProgress}%</span>
                  <span className="text-purple-300">مسار كاميرا سينمائي 360°</span>
                </div>
              </div>
            </div>
          )}

          {/* Video Player Modal */}
          {showVideoModal && generatedVideoUrl && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md z-40 flex items-center justify-center p-4 animate-in fade-in">
              <div className="bg-slate-900 border border-purple-500/40 rounded-2xl max-w-xl w-full p-4 shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
                    <Film className="w-4 h-4" />
                    <span>معاينة الفيديو السينمائي المصيّر HD</span>
                  </div>
                  <button
                    onClick={() => setShowVideoModal(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl overflow-hidden bg-black border border-slate-800 aspect-video flex items-center justify-center">
                  <video
                    src={generatedVideoUrl}
                    controls
                    autoPlay
                    loop
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">تم تنزيل ملف الفيديو تلقائياً (WebM 60FPS)</span>
                  <a
                    href={generatedVideoUrl}
                    download={`Cinematic_Adeko_Render_${design.nameAr.replace(/\s+/g, '_')}.webm`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold transition shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل مرة أخرى</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Exploded View Scrub Slider (when exploded or activated) */}
          {explodeProgress > 0 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-xl border border-cyan-500/40 shadow-2xl flex items-center gap-3 z-20 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-cyan-400">
                <Layers className="w-4 h-4" />
                <span>نسبة التفكيك الحركي:</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={explodeProgress}
                onChange={(e) => setExplodeProgress(parseFloat(e.target.value))}
                className="w-40 sm:w-56 accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono font-bold text-white min-w-[40px]">
                {Math.round(explodeProgress * 100)}%
              </span>
              <button
                onClick={() => {
                  setIsExploded(false);
                  setExplodeProgress(0);
                }}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] transition"
              >
                إعادة تجميع
              </button>
            </div>
          )}

          {/* 3D Projected Screen Annotations (High-Contrast Dimension Badges - toggleable) */}
          {showOverlays && (
            <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden">
              {screenAnnotations.map((anno) => {
                const isGlobalDim = anno.type === 'global_dim';
                return (
                  <div
                    key={anno.id}
                    style={{
                      left: `${anno.x}px`,
                      top: `${anno.y}px`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute px-2 py-1 rounded-md text-[11px] font-mono font-bold whitespace-nowrap shadow-lg border transition-all duration-75 select-none ${
                      isGlobalDim
                        ? 'bg-slate-950/95 text-amber-400 border-amber-500 shadow-amber-500/20 text-xs'
                        : 'bg-slate-900/90 text-cyan-300 border-cyan-500/60 shadow-cyan-500/20 text-[10px]'
                    }`}
                  >
                    {anno.text}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Floating Toggle Button when Collapsed - positioned at bottom right away from Unity Gizmo */}
        {showUnityPanel && !compact && isUnityPanelCollapsed && (
          <button
            onClick={() => setIsUnityPanelCollapsed(false)}
            title="إظهار وتوسيع قائمة محرك Unity والأجزاء"
            className="absolute bottom-4 right-4 z-30 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 text-amber-400 border border-amber-500/50 shadow-2xl backdrop-blur-md text-xs font-bold transition animate-in fade-in"
          >
            <Box className="w-4 h-4 text-amber-400" />
            <span>قائمة أجزاء Unity</span>
            <ChevronLeft className="w-4 h-4 text-slate-400" />
          </button>
        )}

        {/* Floating Mode Dropdown Panel */}
        {showUnityPanel && !compact && !isUnityPanelCollapsed && isUnityPanelFloating && (
          <div className="absolute top-14 right-3 z-30 animate-in fade-in zoom-in-95 duration-150">
            <UnityToolsPanel
              design={design}
              onUpdateDesign={(upd) => onUpdateDesign?.(upd)}
              selectedPart={selectedPart}
              onSelectPart={handleSelectPartFromPanel}
              transformMode={transformMode}
              onChangeTransformMode={setTransformMode}
              transformSpace={transformSpace}
              onChangeTransformSpace={setTransformSpace}
              shadingMode={shadingMode}
              onChangeShadingMode={setShadingMode}
              gridSnapMm={gridSnapMm}
              onChangeGridSnap={setGridSnapMm}
              engineConfig={engineConfig}
              onChangeEngineConfig={setEngineConfig}
              onCaptureUltraHD={handleCaptureUltraHD}
              onResetCameraView={handleSetPresetView}
              sceneRefObj={modelGroupRef.current}
              onCollapse={() => setIsUnityPanelCollapsed(true)}
              isFloating={true}
              onToggleFloating={() => setIsUnityPanelFloating(false)}
            />
          </div>
        )}

        {/* Docked Unity Inspector & Hierarchy Panel on the Right */}
        {showUnityPanel && !compact && !isUnityPanelCollapsed && !isUnityPanelFloating && (
          <UnityToolsPanel
            design={design}
            onUpdateDesign={(upd) => onUpdateDesign?.(upd)}
            selectedPart={selectedPart}
            onSelectPart={handleSelectPartFromPanel}
            transformMode={transformMode}
            onChangeTransformMode={setTransformMode}
            transformSpace={transformSpace}
            onChangeTransformSpace={setTransformSpace}
            shadingMode={shadingMode}
            onChangeShadingMode={setShadingMode}
            gridSnapMm={gridSnapMm}
            onChangeGridSnap={setGridSnapMm}
            engineConfig={engineConfig}
            onChangeEngineConfig={setEngineConfig}
            onCaptureUltraHD={handleCaptureUltraHD}
            onResetCameraView={handleSetPresetView}
            sceneRefObj={modelGroupRef.current}
            onCollapse={() => setIsUnityPanelCollapsed(true)}
            isFloating={false}
            onToggleFloating={() => setIsUnityPanelFloating(true)}
          />
        )}
      </div>

      {/* Material & Texture Shader Studio Modal (Blender & Adeko) */}
      <MaterialTextureModal
        isOpen={isMaterialModalOpen}
        onClose={() => setIsMaterialModalOpen(false)}
        design={design}
        onUpdateDesign={(upd) => onUpdateDesign?.(upd)}
      />

      {/* Insert Window/Door Cavity Modal */}
      <InsertCavityModal
        isOpen={isInsertModalOpen}
        onClose={() => setIsInsertModalOpen(false)}
        design={design}
        onUpdateDesign={(upd) => onUpdateDesign?.(upd)}
      />

      {/* Import & Tune 3D Models (GLB / GLTF / OBJ from Blender & Unity) */}
      <Import3DModal
        isOpen={isImport3DModalOpen}
        onClose={() => setIsImport3DModalOpen(false)}
        currentImportedModels={importedModels}
        onAddImportedModel={(m) => setImportedModels(prev => [...prev, m])}
        onUpdateImportedModel={(m) => setImportedModels(prev => prev.map(item => item.id === m.id ? m : item))}
        onDeleteImportedModel={(id) => setImportedModels(prev => prev.filter(item => item.id !== id))}
        frameWidthCm={Math.round(design.overallWidthMm / 10)}
        frameHeightCm={Math.round(design.overallHeightMm / 10)}
      />

      {/* Cinematic Video Recording Progress HUD */}
      {isVideoRecording && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none animate-in fade-in">
          <div className="bg-slate-900 border border-purple-500/50 p-6 rounded-2xl shadow-2xl max-w-sm w-full space-y-4">
            <div className="flex items-center justify-center">
              <div className="p-3 bg-purple-500/20 text-purple-400 rounded-full animate-pulse border border-purple-500/30">
                <Video className="w-8 h-8" />
              </div>
            </div>
            <div>
              <div className="font-extrabold text-white text-base">جاري تصيير الفيديو السينمائي 360°</div>
              <div className="text-xs text-slate-400 mt-1">توليد دوران الكاميرا والإضاءة الواقعية إطاراً بإطار...</div>
            </div>
            <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700">
              <div
                className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full transition-all duration-150"
                style={{ width: `${videoProgress}%` }}
              />
            </div>
            <div className="font-mono text-purple-400 font-bold text-sm">{videoProgress}%</div>
          </div>
        </div>
      )}

      {/* Cinematic Video Player & Direct Download Modal */}
      {showVideoModal && generatedVideoUrl && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Video className="w-5 h-5 text-purple-400" />
                <h3 className="font-bold text-white text-sm">
                  فيديو الرندر السينمائي 360° - {design.nameAr}
                </h3>
              </div>
              <button
                onClick={() => setShowVideoModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-black flex items-center justify-center">
              <video
                src={generatedVideoUrl}
                controls
                autoPlay
                loop
                playsInline
                className="w-full max-h-[60vh] rounded-lg shadow-lg border border-slate-800 bg-black"
              />
            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs text-slate-400">
                فيديو عالي الدقة بدوران 360° جاهز للمعاينة والمشاركة
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={generatedVideoUrl}
                  download={`3D_Cinematic_${design.nameAr.replace(/\s+/g, '_')}.webm`}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs transition shadow"
                >
                  <Download className="w-4 h-4" />
                  <span>تنزيل الفيديو الآن</span>
                </a>
                <button
                  onClick={() => setShowVideoModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
