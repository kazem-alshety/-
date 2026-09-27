import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  DoorWindowDesign, 
  ProfileSpec, 
  OpeningType, 
  GlassType, 
  MullionDivider,
  SashConfig 
} from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { Viewer3D } from './Viewer3D';
import { 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Plus, 
  Trash2, 
  Grid, 
  Layers, 
  Ruler, 
  Move, 
  MousePointer, 
  SplitSquareVertical, 
  SplitSquareHorizontal,
  Sliders,
  Check,
  Box,
  Columns2,
  ExternalLink,
  Minimize2,
  RotateCcw,
  RotateCw,
  Type,
  Eye,
  EyeOff,
  HelpCircle,
  Undo2,
  Redo2,
  Pencil,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Copy,
  Compass,
  Image as ImageIcon,
  FileText
} from 'lucide-react';
import { exportElementAsImage, exportDiagramAsPdf } from '../utils/exportDiagram';

interface Cad2DEditorProps {
  design: DoorWindowDesign;
  onUpdateDesign: (updated: DoorWindowDesign) => void;
  onOpenSectionModal?: () => void;
  onNavigateToTab?: (tab: '2d' | '3d' | 'optimizer' | 'costing') => void;
}

export const Cad2DEditor: React.FC<Cad2DEditorProps> = ({
  design,
  onUpdateDesign,
  onOpenSectionModal,
  onNavigateToTab,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [activeTool, setActiveTool] = useState<'select' | 'pan' | 'dimension' | 'add_horiz' | 'add_vert'>('select');
  const [selectedElement, setSelectedElement] = useState<{ type: 'sash' | 'mullion' | 'frame'; id: string } | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showInstructions, setShowInstructions] = useState(true);
  const [dimSizeScale, setDimSizeScale] = useState<'normal' | 'large' | 'huge'>('large');
  const [rotationAngle, setRotationAngle] = useState(0);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });

  // Direct Dimension Inline Editing on Blueprint
  const [editingDim, setEditingDim] = useState<'width' | 'height' | null>(null);
  const [tempDimValue, setTempDimValue] = useState<string>('');

  // Manual Dragging of T-Mullion
  const [draggingMullionId, setDraggingMullionId] = useState<string | null>(null);
  const isDraggingMullionRef = useRef(false);
  const draggingMullionIdRef = useRef<string | null>(null);

  // Undo / Redo History Stack
  const historyRef = useRef<DoorWindowDesign[]>([JSON.parse(JSON.stringify(design))]);
  const historyIndexRef = useRef<number>(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  // 3D Live Preview Mode: 'none' | 'split' | 'floating'
  const [preview3DMode, setPreview3DMode] = useState<'none' | 'split' | 'floating'>('none');

  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const fw = spec.frameWidth; // e.g. 50mm
  const sw = spec.sashWidth;  // e.g. 65mm

  // Dimensions
  const W = design.overallWidthMm;
  const H = design.overallHeightMm;

  // Pointer & Pan tracking refs for 100% smooth touch and mouse
  const isPanningRef = useRef(false);
  const startPanRef = useRef({ x: 0, y: 0 });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const initialPinchDistRef = useRef<number | null>(null);
  const initialPinchZoomRef = useRef<number>(1);

  // Commit changes to history and notify parent
  const commitDesignChange = useCallback((updated: DoorWindowDesign) => {
    const curHistory = historyRef.current.slice(0, historyIndexRef.current + 1);
    const newHistory = [...curHistory, JSON.parse(JSON.stringify(updated))];
    if (newHistory.length > 40) newHistory.shift();
    historyRef.current = newHistory;
    historyIndexRef.current = newHistory.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
    onUpdateDesign(updated);
  }, [onUpdateDesign]);

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current > 0) {
      historyIndexRef.current -= 1;
      const prev = historyRef.current[historyIndexRef.current];
      setCanUndo(historyIndexRef.current > 0);
      setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
      onUpdateDesign(JSON.parse(JSON.stringify(prev)));
    }
  }, [onUpdateDesign]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      historyIndexRef.current += 1;
      const next = historyRef.current[historyIndexRef.current];
      setCanUndo(historyIndexRef.current > 0);
      setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
      onUpdateDesign(JSON.parse(JSON.stringify(next)));
    }
  }, [onUpdateDesign]);

  // Keyboard shortcuts: Ctrl+Z, Ctrl+Y, Delete/Backspace, and Ctrl+D
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInputActive = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !isInputActive) {
        if (selectedElement?.type === 'mullion') {
          handleDeleteMullion(selectedElement.id);
        } else if (selectedElement?.type === 'sash' && design.sashes.length > 1) {
          handleDeleteSash(selectedElement.id);
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (selectedElement?.type === 'mullion') {
          handleDuplicateMullion(selectedElement.id);
        } else if (selectedElement?.type === 'sash') {
          handleDuplicateSash(selectedElement.id);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo, selectedElement, design]);

  // Fit into canvas on initial mount or dimension change
  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const padding = 120;
      const availableW = rect.width - padding;
      const availableH = rect.height - padding;
      const scaleW = availableW / (W || 1000);
      const scaleH = availableH / (H || 2000);
      const initialScale = Math.min(scaleW, scaleH, 0.45);
      setZoom(Math.max(0.15, initialScale));
      setPan({
        x: (rect.width - W * initialScale) / 2,
        y: (rect.height - H * initialScale) / 2,
      });
    }
  }, [W, H]);

  // Unified Pointer Down for Touch, Mouse, and Pen (Works 100% on Mobile Android and Desktop)
  const handlePointerDown = (e: React.PointerEvent) => {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch pinch-to-zoom check
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      initialPinchDistRef.current = dist;
      initialPinchZoomRef.current = zoom;
      isPanningRef.current = false;
      setIsPanning(false);
      return;
    }

    // If dragging a T-Mullion
    if (isDraggingMullionRef.current) {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }

    // Pan conditions: Pan tool active, middle click, right click, space/alt key
    if (activeTool === 'pan' || e.button === 1 || e.button === 2 || e.altKey) {
      isPanningRef.current = true;
      startPanRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
      setIsPanning(true);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }

    // In select mode: clicking background allows panning
    if (activeTool === 'select') {
      const target = e.target as HTMLElement;
      if (target === containerRef.current || target.tagName === 'svg' || target.id === 'canvas-bg-rect') {
        isPanningRef.current = true;
        startPanRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
        setIsPanning(true);
        setSelectedElement(null);
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
    }
  };

  // Unified Pointer Move
  const handlePointerMove = (e: React.PointerEvent) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Multi-touch Pinch-to-zoom
    if (activePointersRef.current.size === 2 && initialPinchDistRef.current !== null) {
      const pts = Array.from(activePointersRef.current.values());
      const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const ratio = curDist / initialPinchDistRef.current;
      const nextZoom = Math.min(Math.max(0.08, initialPinchZoomRef.current * ratio), 4);
      setZoom(nextZoom);
      return;
    }

    // Calculate blueprint cursor coordinates
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const mouseX = (e.clientX - rect.left - pan.x) / zoom;
      const mouseY = (rect.height - (e.clientY - rect.top - pan.y)) / zoom;
      setCursorPos({
        x: Math.round(Math.max(0, Math.min(W, mouseX))),
        y: Math.round(Math.max(0, Math.min(H, mouseY))),
      });

      // T-Mullion Interactive Dragging
      if (isDraggingMullionRef.current && draggingMullionIdRef.current) {
        const mul = design.mullions.find(m => m.id === draggingMullionIdRef.current);
        if (mul) {
          if (mul.orientation === 'vertical') {
            const rawX = (e.clientX - rect.left - pan.x) / zoom;
            // Snap to 10mm and clamp inside window opening
            const clampedX = Math.round(Math.max(fw + 80, Math.min(W - fw - 80, rawX)) / 10) * 10;
            updateMullionPosition(mul.id, clampedX, false);
          } else {
            const rawY = (e.clientY - rect.top - pan.y) / zoom;
            const clampedY = Math.round(Math.max(fw + 80, Math.min(H - fw - 80, rawY)) / 10) * 10;
            updateMullionPosition(mul.id, clampedY, false);
          }
        }
        return;
      }
    }

    // Pan dragging
    if (isPanningRef.current) {
      setPan({
        x: e.clientX - startPanRef.current.x,
        y: e.clientY - startPanRef.current.y,
      });
    }
  };

  // Unified Pointer Up
  const handlePointerUp = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      initialPinchDistRef.current = null;
    }

    if (isDraggingMullionRef.current) {
      isDraggingMullionRef.current = false;
      draggingMullionIdRef.current = null;
      setDraggingMullionId(null);
      // Commit final position to history
      commitDesignChange({ ...design });
    }

    if (isPanningRef.current) {
      isPanningRef.current = false;
      setIsPanning(false);
    }
  };

  const handlePointerCancel = (e: React.PointerEvent) => {
    activePointersRef.current.delete(e.pointerId);
    initialPinchDistRef.current = null;
    isPanningRef.current = false;
    setIsPanning(false);
    isDraggingMullionRef.current = false;
    draggingMullionIdRef.current = null;
    setDraggingMullionId(null);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    const newZoom = Math.min(Math.max(0.08, zoom * zoomFactor), 4);

    const newPanX = mouseX - (mouseX - pan.x) * (newZoom / zoom);
    const newPanY = mouseY - (mouseY - pan.y) * (newZoom / zoom);

    setZoom(newZoom);
    setPan({ x: newPanX, y: newPanY });
  };

  // Update T-Mullion position and dynamically adjust sashes
  const updateMullionPosition = (mullionId: string, newPosMm: number, commit = true) => {
    const mul = design.mullions.find(m => m.id === mullionId);
    if (!mul) return;

    const updatedMullions = design.mullions.map(m => 
      m.id === mullionId ? { ...m, positionMm: newPosMm } : m
    );

    // Adjust adjoining sashes proportionally
    let updatedSashes = [...design.sashes];
    if (mul.orientation === 'vertical') {
      const innerW = W - 2 * fw;
      const newRatio = (newPosMm - fw) / innerW;
      
      // Update sashes splitting at vertical line
      if (design.sashes.length === 2 && design.sashes[0].yRatio === 0 && design.sashes[1].yRatio === 0) {
        updatedSashes = [
          { ...design.sashes[0], widthRatio: newRatio },
          { ...design.sashes[1], xRatio: newRatio, widthRatio: 1 - newRatio }
        ];
      }
    } else {
      const innerH = H - 2 * fw;
      const newRatio = (newPosMm - fw) / innerH;
      if (design.sashes.length === 2 && design.sashes[0].xRatio === 0 && design.sashes[1].xRatio === 0) {
        updatedSashes = [
          { ...design.sashes[0], heightRatio: newRatio },
          { ...design.sashes[1], yRatio: newRatio, heightRatio: 1 - newRatio }
        ];
      }
    }

    const updatedDesign: DoorWindowDesign = {
      ...design,
      mullions: updatedMullions,
      sashes: updatedSashes,
    };

    if (commit) {
      commitDesignChange(updatedDesign);
    } else {
      onUpdateDesign(updatedDesign);
    }
  };

  // Direct dimension submit
  const handleSaveDirectDimension = (type: 'width' | 'height') => {
    const val = parseInt(tempDimValue, 10);
    if (!isNaN(val) && val >= 300 && val <= 8000) {
      const updated = type === 'width' 
        ? { ...design, overallWidthMm: val }
        : { ...design, overallHeightMm: val };
      commitDesignChange(updated);
    }
    setEditingDim(null);
  };


  // Quick Horizontal Mullion insertion / Split (فصل أفقي فعلي)
  const handleAddHorizontalMullion = () => {
    // 1. If a sash is selected, split that specific sash horizontally
    if (selectedElement?.type === 'sash') {
      const targetSash = design.sashes.find(s => s.id === selectedElement.id);
      if (targetSash) {
        const splitYRatio = targetSash.yRatio + targetSash.heightRatio / 2;
        const posMm = Math.round(fw + (H - 2 * fw) * splitYRatio);

        const newMullion: MullionDivider = {
          id: `mul_h_${Date.now()}`,
          orientation: 'horizontal',
          positionMm: posMm,
          thicknessMm: spec.mullionWidth,
        };

        const sashBottom: SashConfig = {
          ...targetSash,
          id: `sash_b_${Date.now()}`,
          yRatio: targetSash.yRatio,
          heightRatio: targetSash.heightRatio / 2,
        };

        const sashTop: SashConfig = {
          ...targetSash,
          id: `sash_t_${Date.now() + 1}`,
          yRatio: targetSash.yRatio + targetSash.heightRatio / 2,
          heightRatio: targetSash.heightRatio / 2,
          type: 'fixed',
        };

        const remainingSashes = design.sashes.filter(s => s.id !== targetSash.id);
        onUpdateDesign({
          ...design,
          mullions: [...design.mullions, newMullion],
          sashes: [...remainingSashes, sashBottom, sashTop],
        });
        setSelectedElement({ type: 'sash', id: sashBottom.id });
        return;
      }
    }

    // 2. Default: split window horizontally in half
    const pos = Math.round(H / 2);
    const newMullion: MullionDivider = {
      id: `mul_h_${Date.now()}`,
      orientation: 'horizontal',
      positionMm: pos,
      thicknessMm: spec.mullionWidth,
    };

    if (design.sashes.length <= 1) {
      const baseSash = design.sashes[0] || {
        type: 'hinged_left',
        glassType: 'clear_double',
        xRatio: 0,
        yRatio: 0,
        widthRatio: 1,
        heightRatio: 1,
      };

      const sashBottom: SashConfig = {
        ...baseSash,
        id: `sash_b_${Date.now()}`,
        xRatio: 0,
        yRatio: 0,
        widthRatio: 1,
        heightRatio: 0.5,
        type: 'fixed',
      };

      const sashTop: SashConfig = {
        ...baseSash,
        id: `sash_t_${Date.now() + 1}`,
        xRatio: 0,
        yRatio: 0.5,
        widthRatio: 1,
        heightRatio: 0.5,
        type: baseSash.type === 'fixed' ? 'hinged_left' : baseSash.type,
      };

      onUpdateDesign({
        ...design,
        mullions: [...design.mullions, newMullion],
        sashes: [sashBottom, sashTop],
      });
      setSelectedElement({ type: 'sash', id: sashTop.id });
    } else {
      // Split the largest sash crossing the horizontal line
      const middleRatio = 0.5;
      const targetSash = design.sashes.find(s => s.yRatio <= middleRatio && s.yRatio + s.heightRatio >= middleRatio) || design.sashes[0];
      const newBottomHeight = Math.max(0.1, middleRatio - targetSash.yRatio);
      const newTopHeight = Math.max(0.1, (targetSash.yRatio + targetSash.heightRatio) - middleRatio);

      const sashBottom: SashConfig = {
        ...targetSash,
        id: `sash_b_${Date.now()}`,
        heightRatio: newBottomHeight,
      };

      const sashTop: SashConfig = {
        ...targetSash,
        id: `sash_t_${Date.now() + 1}`,
        yRatio: middleRatio,
        heightRatio: newTopHeight,
        type: 'fixed',
      };

      const remaining = design.sashes.filter(s => s.id !== targetSash.id);
      onUpdateDesign({
        ...design,
        mullions: [...design.mullions, newMullion],
        sashes: [...remaining, sashBottom, sashTop],
      });
      setSelectedElement({ type: 'sash', id: sashTop.id });
    }
  };

  // Quick Vertical Mullion insertion / Split (فصل رأسي فعلي)
  const handleAddVerticalMullion = () => {
    // 1. If a sash is selected, split that specific sash vertically
    if (selectedElement?.type === 'sash') {
      const targetSash = design.sashes.find(s => s.id === selectedElement.id);
      if (targetSash) {
        const splitXRatio = targetSash.xRatio + targetSash.widthRatio / 2;
        const posMm = Math.round(fw + (W - 2 * fw) * splitXRatio);

        const newMullion: MullionDivider = {
          id: `mul_v_${Date.now()}`,
          orientation: 'vertical',
          positionMm: posMm,
          thicknessMm: spec.mullionWidth,
        };

        const sashLeft: SashConfig = {
          ...targetSash,
          id: `sash_l_${Date.now()}`,
          xRatio: targetSash.xRatio,
          widthRatio: targetSash.widthRatio / 2,
        };

        const sashRight: SashConfig = {
          ...targetSash,
          id: `sash_r_${Date.now() + 1}`,
          xRatio: targetSash.xRatio + targetSash.widthRatio / 2,
          widthRatio: targetSash.widthRatio / 2,
          type: targetSash.type === 'hinged_left' ? 'hinged_right' : targetSash.type,
        };

        const remainingSashes = design.sashes.filter(s => s.id !== targetSash.id);
        onUpdateDesign({
          ...design,
          mullions: [...design.mullions, newMullion],
          sashes: [...remainingSashes, sashLeft, sashRight],
        });
        setSelectedElement({ type: 'sash', id: sashRight.id });
        return;
      }
    }

    // 2. Default: split window vertically in half
    const pos = Math.round(W / 2);
    const newMullion: MullionDivider = {
      id: `mul_v_${Date.now()}`,
      orientation: 'vertical',
      positionMm: pos,
      thicknessMm: spec.mullionWidth,
    };

    if (design.sashes.length <= 1) {
      const baseSash = design.sashes[0] || {
        type: 'hinged_left',
        glassType: 'clear_double',
        xRatio: 0,
        yRatio: 0,
        widthRatio: 1,
        heightRatio: 1,
      };

      const sashLeft: SashConfig = {
        ...baseSash,
        id: `sash_l_${Date.now()}`,
        xRatio: 0,
        yRatio: 0,
        widthRatio: 0.5,
        heightRatio: 1,
        type: 'hinged_left',
      };

      const sashRight: SashConfig = {
        ...baseSash,
        id: `sash_r_${Date.now() + 1}`,
        xRatio: 0.5,
        yRatio: 0,
        widthRatio: 0.5,
        heightRatio: 1,
        type: 'hinged_right',
      };

      onUpdateDesign({
        ...design,
        mullions: [...design.mullions, newMullion],
        sashes: [sashLeft, sashRight],
      });
      setSelectedElement({ type: 'sash', id: sashRight.id });
    } else {
      const middleRatio = 0.5;
      const targetSash = design.sashes.find(s => s.xRatio <= middleRatio && s.xRatio + s.widthRatio >= middleRatio) || design.sashes[0];
      const newLeftWidth = Math.max(0.1, middleRatio - targetSash.xRatio);
      const newRightWidth = Math.max(0.1, (targetSash.xRatio + targetSash.widthRatio) - middleRatio);

      const sashLeft: SashConfig = {
        ...targetSash,
        id: `sash_l_${Date.now()}`,
        widthRatio: newLeftWidth,
      };

      const sashRight: SashConfig = {
        ...targetSash,
        id: `sash_r_${Date.now() + 1}`,
        xRatio: middleRatio,
        widthRatio: newRightWidth,
        type: 'hinged_right',
      };

      const remaining = design.sashes.filter(s => s.id !== targetSash.id);
      onUpdateDesign({
        ...design,
        mullions: [...design.mullions, newMullion],
        sashes: [...remaining, sashLeft, sashRight],
      });
      setSelectedElement({ type: 'sash', id: sashRight.id });
    }
  };

  const handleDeleteMullion = (id: string) => {
    setSelectedElement(null);
    commitDesignChange({
      ...design,
      mullions: design.mullions.filter(m => m.id !== id),
    });
  };

  const handleDeleteSash = (id: string) => {
    if (design.sashes.length <= 1) {
      return;
    }
    setSelectedElement(null);
    commitDesignChange({
      ...design,
      sashes: design.sashes.filter(s => s.id !== id),
    });
  };

  const handleMoveMullion = (id: string, dir: 'up' | 'down') => {
    const idx = design.mullions.findIndex(m => m.id === id);
    if (idx === -1) return;
    const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= design.mullions.length) return;
    const newArr = [...design.mullions];
    const [moved] = newArr.splice(idx, 1);
    newArr.splice(targetIdx, 0, moved);
    commitDesignChange({ ...design, mullions: newArr });
  };

  const handleMoveSash = (id: string, dir: 'up' | 'down') => {
    const idx = design.sashes.findIndex(s => s.id === id);
    if (idx === -1) return;
    const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= design.sashes.length) return;
    const newArr = [...design.sashes];
    const [moved] = newArr.splice(idx, 1);
    newArr.splice(targetIdx, 0, moved);
    commitDesignChange({ ...design, sashes: newArr });
  };

  const handleDuplicateMullion = (id: string) => {
    const orig = design.mullions.find(m => m.id === id);
    if (!orig) return;
    const duplicated: MullionDivider = {
      ...orig,
      id: `mul_${Date.now()}`,
      positionMm: Math.min(
        orig.orientation === 'horizontal' ? H - fw - 60 : W - fw - 60,
        orig.positionMm + 80
      ),
    };
    commitDesignChange({ ...design, mullions: [...design.mullions, duplicated] });
    setSelectedElement({ type: 'mullion', id: duplicated.id });
  };

  const handleDuplicateSash = (id: string) => {
    const orig = design.sashes.find(s => s.id === id);
    if (!orig) return;
    const duplicated: SashConfig = {
      ...orig,
      id: `sash_${Date.now()}`,
      xRatio: Math.min(0.65, orig.xRatio + 0.1),
    };
    commitDesignChange({ ...design, sashes: [...design.sashes, duplicated] });
    setSelectedElement({ type: 'sash', id: duplicated.id });
  };

  // Change sash opening
  const handleUpdateSashOpening = (sashId: string, type: OpeningType) => {
    const updated = design.sashes.map(s => s.id === sashId ? { ...s, type } : s);
    onUpdateDesign({ ...design, sashes: updated });
  };

  // Change sash glass/infill
  const handleUpdateSashGlass = (sashId: string, glassType: GlassType) => {
    const updated = design.sashes.map(s => s.id === sashId ? { ...s, glassType } : s);
    onUpdateDesign({ ...design, sashes: updated });
  };

  // Selected sash details
  const currentSash = selectedElement?.type === 'sash'
    ? design.sashes.find(s => s.id === selectedElement.id)
    : null;

  return (
    <div className="relative flex flex-col h-full w-full min-h-0 min-w-0 bg-slate-950 select-none overflow-hidden border border-slate-800 rounded-xl">
      {/* Top Toolbar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/90 backdrop-blur border-b border-slate-800 z-10 text-xs shrink-0 overflow-x-auto min-w-0">
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Undo / Redo buttons */}
          <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-800">
            <button
              onClick={handleUndo}
              disabled={!canUndo}
              title="تراجع خطوة للخلف (Ctrl + Z)"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition ${canUndo ? 'text-amber-400 hover:bg-slate-800' : 'text-slate-600 cursor-not-allowed opacity-40'}`}
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>تراجع</span>
            </button>
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              title="إعادة خطوة للأمام (Ctrl + Y)"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold transition ${canRedo ? 'text-cyan-400 hover:bg-slate-800' : 'text-slate-600 cursor-not-allowed opacity-40'}`}
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span>إعادة</span>
            </button>
          </div>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          <button
            onClick={() => setActiveTool('select')}
            title="أداة التحديد والفحص واختيار الضلف (سهم)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded font-bold transition text-[11px] ${activeTool === 'select' ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-400' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <MousePointer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تحديد (سهم)</span>
          </button>
          <button
            onClick={() => setActiveTool('pan')}
            title="أداة التحريك والإزاحة بالسحب في الشاشة (يد / تحريك)"
            className={`flex items-center gap-1 px-2.5 py-1 rounded font-bold transition text-[11px] ${activeTool === 'pan' ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-400' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            <Move className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تحريك (سحب)</span>
          </button>
          <div className="h-4 w-px bg-slate-800 mx-0.5" />
          <button
            onClick={handleAddHorizontalMullion}
            title="فصل وتقسيم أفقي بقاطع T (يقسم الشباك أو الضلفة المحددة أفقياً)"
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition text-[11px] shadow-sm shadow-emerald-900/40"
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5 text-emerald-100" />
            <span>فصل أفقي T</span>
          </button>
          <button
            onClick={handleAddVerticalMullion}
            title="فصل وتقسيم رأسي بقاطع T (يقسم الشباك أو الضلفة المحددة رأسياً)"
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition text-[11px] shadow-sm shadow-emerald-900/40"
          >
            <SplitSquareVertical className="w-3.5 h-3.5 text-emerald-100" />
            <span>فصل رأسي T</span>
          </button>
          <div className="h-4 w-px bg-slate-800 mx-0.5" />
          {/* Hide/Show Instructions Toggle */}
          <button
            onClick={() => setShowInstructions(!showInstructions)}
            title="إخفاء أو إظهار الرسائل التوضيحية والإرشادات"
            className={`flex items-center gap-1 px-2 py-1 rounded font-semibold transition text-[11px] ${showInstructions ? 'bg-slate-800 text-cyan-300 border border-cyan-800/40' : 'bg-slate-900 text-slate-500 hover:text-slate-300'}`}
          >
            {showInstructions ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
            <span className="hidden sm:inline">{showInstructions ? 'إخفاء الإرشادات' : 'إظهار الإرشادات'}</span>
          </button>
          <div className="h-4 w-px bg-slate-800 mx-0.5" />
          {onOpenSectionModal && (
            <button
              onClick={onOpenSectionModal}
              title="عرض قطاع البروفيل الهندسي (Cross Section)"
              className="flex items-center gap-1 px-2 py-1 rounded bg-cyan-950/70 border border-cyan-800/80 text-cyan-300 hover:bg-cyan-900 transition text-[11px]"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>مقطع البروفيل</span>
            </button>
          )}

          {/* 3D Preview Mode Switcher */}
          <div className="h-4 w-px bg-slate-800 mx-0.5" />
          <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded border border-slate-800">
            <button
              onClick={() => setPreview3DMode('none')}
              title="عرض المخطط 2D فقط"
              className={`px-2 py-1 rounded text-[11px] font-semibold transition ${preview3DMode === 'none' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              2D فقط
            </button>
            <button
              onClick={() => setPreview3DMode(preview3DMode === 'split' ? 'none' : 'split')}
              title="معاينة 3D متزامنة جنباً إلى جنب (Split View)"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition ${preview3DMode === 'split' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <Columns2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">معاينة 3D مدمجة (Split)</span>
              <span className="md:hidden">3D Split</span>
            </button>
            <button
              onClick={() => setPreview3DMode(preview3DMode === 'floating' ? 'none' : 'floating')}
              title="معاينة 3D عائمة ومصغرة (Picture in Picture)"
              className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition ${preview3DMode === 'floating' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'}`}
            >
              <Box className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden md:inline">نافذة 3D عائمة</span>
              <span className="md:hidden">3D PiP</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Quick overall size inputs */}
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded border border-slate-800 text-slate-300 text-xs">
            <span className="text-amber-400 font-mono font-bold">W:</span>
            <input
              type="number"
              value={design.overallWidthMm}
              onChange={(e) => onUpdateDesign({ ...design, overallWidthMm: Math.max(300, parseInt(e.target.value) || 300) })}
              className="w-14 bg-transparent text-center font-mono text-white focus:outline-none focus:text-amber-300"
              step="10"
            />
            <span className="text-slate-500 font-mono">×</span>
            <span className="text-amber-400 font-mono font-bold">H:</span>
            <input
              type="number"
              value={design.overallHeightMm}
              onChange={(e) => onUpdateDesign({ ...design, overallHeightMm: Math.max(300, parseInt(e.target.value) || 300) })}
              className="w-14 bg-transparent text-center font-mono text-white focus:outline-none focus:text-amber-300"
              step="10"
            />
            <span className="text-slate-500 font-mono text-[10px]">مم</span>
          </div>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          {/* 2D Canvas Rotation Controls */}
          <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded border border-slate-800">
            <button
              onClick={() => setRotationAngle(prev => (prev - 90 + 360) % 360)}
              title="تدوير المخطط 2D عكس عقارب الساعة (-90°)"
              className="p-1 rounded text-slate-300 hover:text-amber-400 hover:bg-slate-800 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setRotationAngle(0)}
              title="إعادة زاوية المخطط للوضع الافتراضي (0°)"
              className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold text-amber-400 hover:bg-slate-800 transition"
            >
              {rotationAngle}°
            </button>
            <button
              onClick={() => setRotationAngle(prev => (prev + 90) % 360)}
              title="تدوير المخطط 2D مع عقارب الساعة (+90°)"
              className="p-1 rounded text-slate-300 hover:text-amber-400 hover:bg-slate-800 transition"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          {/* Dimension Font Size Selector */}
          <button
            onClick={() => {
              const next = dimSizeScale === 'normal' ? 'large' : dimSizeScale === 'large' ? 'huge' : 'normal';
              setDimSizeScale(next);
            }}
            title={`تغيير حجم خط القياسات (الحالي: ${dimSizeScale === 'huge' ? 'كبير جداً' : dimSizeScale === 'large' ? 'كبير' : 'عادي'})`}
            className="flex items-center gap-1 px-2 py-1 rounded bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-slate-300 transition text-[11px]"
          >
            <Type className="w-3 h-3 text-amber-400" />
            <span className="font-bold text-amber-400 font-mono">
              {dimSizeScale === 'huge' ? 'خط A++' : dimSizeScale === 'large' ? 'خط A+' : 'خط A'}
            </span>
          </button>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          {/* View Toggles */}
          <button
            onClick={() => setShowGrid(!showGrid)}
            title="إظهار/إخفاء الشبكة (Grid)"
            className={`p-1.5 rounded transition ${showGrid ? 'text-amber-400 bg-slate-800' : 'text-slate-500 hover:bg-slate-800'}`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowDimensions(!showDimensions)}
            title="إظهار/إخفاء المقاسات (Dimensions)"
            className={`p-1.5 rounded transition ${showDimensions ? 'text-amber-400 bg-slate-800' : 'text-slate-500 hover:bg-slate-800'}`}
          >
            <Ruler className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                const scale = Math.min((rect.width - 100) / W, (rect.height - 100) / H, 0.45);
                setZoom(scale);
                setRotationAngle(0);
                setPan({
                  x: (rect.width - W * scale) / 2,
                  y: (rect.height - H * scale) / 2,
                });
              }
            }}
            title="توسيط وملاءمة الشاشة (Zoom Extents)"
            className="p-1.5 rounded text-slate-300 hover:bg-slate-800 transition"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom(prev => Math.min(prev * 1.25, 4))}
            title="تكبير"
            className="p-1.5 rounded text-slate-300 hover:bg-slate-800 transition"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => setZoom(prev => Math.max(prev / 1.25, 0.08))}
            title="تصغير"
            className="p-1.5 rounded text-slate-300 hover:bg-slate-800 transition"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          {/* Export Diagram as Image or PDF */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => exportElementAsImage('cad_main_svg', `${design.nameAr}_مخطط_2D`)}
              title="حفظ مخطط الأجزاء كصورة عالية الدقة (PNG)"
              className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 hover:border-cyan-500/50 transition text-[11px] font-bold"
            >
              <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">صورة PNG</span>
            </button>
            <button
              onClick={() => exportDiagramAsPdf('cad_main_svg', design)}
              title="تصدير مخطط الأجزاء وقائمة القص كملف PDF هندسي للطباعة"
              className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 border border-amber-500/40 transition text-[11px] font-bold"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">مخطط PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Editor Content Area (Supporting Split View & PiP) */}
      <div className="flex-1 min-h-0 min-w-0 flex flex-col md:flex-row w-full h-full overflow-hidden relative">
        {/* 2D Interactive Canvas Pane */}
        <div 
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onWheel={handleWheel}
          className={`relative flex-1 min-h-0 min-w-0 w-full h-full overflow-hidden ${activeTool === 'pan' || isPanning ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
          style={{
            touchAction: 'none',
            backgroundColor: '#090d16',
            backgroundImage: showGrid 
              ? `radial-gradient(circle, rgba(71, 85, 105, 0.3) 1px, transparent 1px)` 
              : 'none',
            backgroundSize: `${30 * zoom}px ${30 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
        {/* Active Pan Indicator Banner */}
        {activeTool === 'pan' && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-amber-500 text-slate-950 font-bold px-3 py-1.5 rounded-full shadow-xl text-xs pointer-events-auto ring-2 ring-amber-400/50">
            <Move className="w-3.5 h-3.5 animate-pulse" />
            <span>أداة التحريك نشطة: اسحب بإصبعك أو الماوس في أي مكان لتحريك المخطط</span>
            <button
              onClick={() => {
                if (containerRef.current) {
                  const rect = containerRef.current.getBoundingClientRect();
                  setPan({ x: (rect.width - W * zoom) / 2, y: (rect.height - H * zoom) / 2 });
                }
              }}
              className="bg-slate-950 text-amber-300 hover:text-white px-2 py-0.5 rounded text-[10px] ml-1 transition"
            >
              توسيط
            </button>
          </div>
        )}

        <svg
          id="cad_main_svg"
          className={`absolute inset-0 w-full h-full ${activeTool === 'pan' ? 'pointer-events-none' : ''}`}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          viewBox={`-200 -200 ${W + 400} ${H + 400}`}
        >
          <defs>
            {/* Realistic Aluminum Profile Metallic Gradient */}
            <linearGradient id="aluMetallic" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="25%" stopColor="#64748b" />
              <stop offset="50%" stopColor="#94a3b8" />
              <stop offset="75%" stopColor="#475569" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>

            {/* Aluminum Sash Metallic Gradient */}
            <linearGradient id="aluSashGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="30%" stopColor="#64748b" />
              <stop offset="70%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            {/* Polyamide Thermal Break Core Texture */}
            <pattern id="polyamideBreak" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="#0f172a" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#020617" strokeWidth="2" />
            </pattern>

            {/* EPDM Rubber Glazing Gasket Pattern */}
            <pattern id="epdmGasket" width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" fill="#090d16" />
              <circle cx="2" cy="2" r="0.75" fill="#334155" />
            </pattern>

            {/* Aluminum Profile Hatch Pattern */}
            <pattern id="aluHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="#1e293b" />
              <line x1="0" y1="0" x2="0" y2="8" stroke="#475569" strokeWidth="1.2" />
            </pattern>

            {/* Wood Texture Pattern */}
            <pattern id="woodHatch" width="20" height="20" patternUnits="userSpaceOnUse">
              <rect width="20" height="20" fill="#451a03" />
              <path d="M 0 5 Q 10 10 20 5 M 0 15 Q 10 20 20 15" stroke="#78350f" strokeWidth="1" fill="none" opacity="0.6" />
            </pattern>

            {/* Realistic Tinted Double Glazing Gradient */}
            <linearGradient id="glassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
              <stop offset="35%" stopColor="#0284c7" stopOpacity="0.14" />
              <stop offset="70%" stopColor="#0369a1" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.38" />
            </linearGradient>

            <linearGradient id="glassReflection" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.25" />
              <stop offset="40%" stopColor="#ffffff" stopOpacity="0.03" />
              <stop offset="60%" stopColor="#ffffff" stopOpacity="0.0" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.15" />
            </linearGradient>

            <linearGradient id="frostedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f1f5f9" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.75" />
            </linearGradient>

            {/* Arrow Marker for Dimensions */}
            <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill="#f59e0b" />
            </marker>

            {/* Drop Shadow Filter for Realistic Hardware */}
            <filter id="hardwareShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="2" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.75" />
            </filter>
          </defs>

          {/* Main Drawing Rotatable Content Group */}
          <g transform={`rotate(${rotationAngle}, ${W / 2}, ${H / 2})`}>
            {/* 1. Outer Wall Opening Reference */}
            <rect
              x={-15}
              y={-15}
              width={W + 30}
              height={H + 30}
              fill="none"
              stroke="#1e293b"
              strokeWidth="3"
              strokeDasharray="8 6"
            />

          {/* 2. Outer Frame (الحلق الخارجي) */}
          <g 
            className={activeTool === 'pan' ? 'pointer-events-none' : 'cursor-pointer pointer-events-auto'}
            onClick={() => {
              if (activeTool === 'select') setSelectedElement({ type: 'frame', id: 'outer_frame' });
            }}
          >
            {/* Frame Outer Body */}
            <rect
              x="0"
              y="0"
              width={W}
              height={H}
              fill="url(#aluHatch)"
              stroke="#64748b"
              strokeWidth="2.5"
            />
            {/* Frame Inner Opening Cutout */}
            <rect
              x={fw}
              y={fw}
              width={W - 2 * fw}
              height={H - 2 * fw}
              fill="#090d16"
              stroke="#475569"
              strokeWidth="2"
            />
            {/* 45 Degree Corner Miters (شطفة الزوايا 45 درجة) */}
            <line x1="0" y1="0" x2={fw} y2={fw} stroke="#94a3b8" strokeWidth="1.5" />
            <line x1={W} y1="0" x2={W - fw} y2={fw} stroke="#94a3b8" strokeWidth="1.5" />
            <line x1={W} y1={H} x2={W - fw} y2={H - fw} stroke="#94a3b8" strokeWidth="1.5" />
            <line x1="0" y1={H} x2={fw} y2={H - fw} stroke="#94a3b8" strokeWidth="1.5" />
          </g>

          {/* 3. Mullions & Transoms (القواطع T) مع إمكانية السحب والتحريك المباشر */}
          {design.mullions.map((mul) => {
            const isSelected = selectedElement?.id === mul.id;
            const isDragging = draggingMullionId === mul.id;
            const th = mul.thicknessMm;

            if (mul.orientation === 'horizontal') {
              const y = mul.positionMm;
              const distFromBottom = H - y;
              const distFromTop = y;

              return (
                <g 
                  key={mul.id} 
                  className={activeTool === 'pan' ? 'pointer-events-none' : 'cursor-row-resize pointer-events-auto'}
                  onPointerDown={(e) => {
                    if (activeTool !== 'pan') {
                      e.stopPropagation();
                      isDraggingMullionRef.current = true;
                      draggingMullionIdRef.current = mul.id;
                      setDraggingMullionId(mul.id);
                      setSelectedElement({ type: 'mullion', id: mul.id });
                    }
                  }}
                  onClick={(e) => {
                    if (activeTool === 'select') {
                      e.stopPropagation();
                      setSelectedElement({ type: 'mullion', id: mul.id });
                    }
                  }}
                >
                  {/* Outer Mullion Bar with Metallic Gradient */}
                  <rect
                    x={fw}
                    y={y - th / 2}
                    width={W - 2 * fw}
                    height={th}
                    fill={isSelected || isDragging ? '#2563eb' : 'url(#aluMetallic)'}
                    stroke={isSelected || isDragging ? '#60a5fa' : '#64748b'}
                    strokeWidth={isSelected || isDragging ? 2.5 : 1.5}
                  />

                  {/* Polyamide Thermal Break Core Strip */}
                  <rect
                    x={fw}
                    y={y - 2.5}
                    width={W - 2 * fw}
                    height={5}
                    fill="url(#polyamideBreak)"
                  />

                  {/* Centerline */}
                  <line 
                    x1={fw} 
                    y1={y} 
                    x2={W - fw} 
                    y2={y} 
                    stroke="#38bdf8" 
                    strokeDasharray="4 4" 
                    strokeWidth="1" 
                  />

                  {/* Interactive Drag Handle Badge at Center */}
                  <g transform={`translate(${W / 2}, ${y})`}>
                    <rect
                      x={-75}
                      y={-14}
                      width={150}
                      height={28}
                      rx={14}
                      fill={isSelected || isDragging ? '#1d4ed8' : '#0f172a'}
                      stroke={isSelected || isDragging ? '#93c5fd' : '#38bdf8'}
                      strokeWidth={1.5}
                      filter="url(#hardwareShadow)"
                    />
                    <text
                      x={0}
                      y={0}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#f8fafc"
                      fontSize={11}
                      fontWeight="bold"
                      fontFamily="'Cairo', sans-serif"
                    >
                      ↕️ جلسة: {Math.round(distFromBottom)} مم
                    </text>
                  </g>

                  {/* Real-time dimension extension lines when selected or dragging */}
                  {(isSelected || isDragging) && (
                    <g className="font-mono pointer-events-none">
                      {/* Line to bottom (Sill) */}
                      <line x1={-30} y1={y} x2={-30} y2={H} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" />
                      <line x1={-38} y1={y} x2={-22} y2={y} stroke="#38bdf8" strokeWidth="1.5" />
                      <line x1={-38} y1={H} x2={-22} y2={H} stroke="#38bdf8" strokeWidth="1.5" />
                      <rect x={-75} y={y + (H - y) / 2 - 10} width={60} height={20} rx={4} fill="#090d16" stroke="#38bdf8" strokeWidth="1" />
                      <text x={-45} y={y + (H - y) / 2} textAnchor="middle" dominantBaseline="middle" fill="#38bdf8" fontSize={10} fontWeight="bold">
                        {Math.round(distFromBottom)}
                      </text>

                      {/* Line to top */}
                      <line x1={-30} y1={0} x2={-30} y2={y} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
                      <line x1={-38} y1={0} x2={-22} y2={0} stroke="#f59e0b" strokeWidth="1.5" />
                      <rect x={-75} y={y / 2 - 10} width={60} height={20} rx={4} fill="#090d16" stroke="#f59e0b" strokeWidth="1" />
                      <text x={-45} y={y / 2} textAnchor="middle" dominantBaseline="middle" fill="#f59e0b" fontSize={10} fontWeight="bold">
                        {Math.round(distFromTop)}
                      </text>
                    </g>
                  )}
                </g>
              );
            } else {
              const x = mul.positionMm;
              const distFromLeft = x;
              const distFromRight = W - x;

              return (
                <g 
                  key={mul.id}
                  className={activeTool === 'pan' ? 'pointer-events-none' : 'cursor-col-resize pointer-events-auto'}
                  onPointerDown={(e) => {
                    if (activeTool !== 'pan') {
                      e.stopPropagation();
                      isDraggingMullionRef.current = true;
                      draggingMullionIdRef.current = mul.id;
                      setDraggingMullionId(mul.id);
                      setSelectedElement({ type: 'mullion', id: mul.id });
                    }
                  }}
                  onClick={(e) => {
                    if (activeTool === 'select') {
                      e.stopPropagation();
                      setSelectedElement({ type: 'mullion', id: mul.id });
                    }
                  }}
                >
                  {/* Outer Mullion Bar with Metallic Gradient */}
                  <rect
                    x={x - th / 2}
                    y={fw}
                    width={th}
                    height={H - 2 * fw}
                    fill={isSelected || isDragging ? '#2563eb' : 'url(#aluMetallic)'}
                    stroke={isSelected || isDragging ? '#60a5fa' : '#64748b'}
                    strokeWidth={isSelected || isDragging ? 2.5 : 1.5}
                  />

                  {/* Polyamide Thermal Break Core Strip */}
                  <rect
                    x={x - 2.5}
                    y={fw}
                    width={5}
                    height={H - 2 * fw}
                    fill="url(#polyamideBreak)"
                  />

                  {/* Centerline */}
                  <line 
                    x1={x} 
                    y1={fw} 
                    x2={x} 
                    y2={H - fw} 
                    stroke="#38bdf8" 
                    strokeDasharray="4 4" 
                    strokeWidth="1" 
                  />

                  {/* Interactive Drag Handle Badge at Center */}
                  <g transform={`translate(${x}, ${H / 2})`}>
                    <rect
                      x={-75}
                      y={-14}
                      width={150}
                      height={28}
                      rx={14}
                      fill={isSelected || isDragging ? '#1d4ed8' : '#0f172a'}
                      stroke={isSelected || isDragging ? '#93c5fd' : '#38bdf8'}
                      strokeWidth={1.5}
                      filter="url(#hardwareShadow)"
                    />
                    <text
                      x={0}
                      y={0}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill="#f8fafc"
                      fontSize={11}
                      fontWeight="bold"
                      fontFamily="'Cairo', sans-serif"
                    >
                      ↔️ يسار: {Math.round(distFromLeft)} مم
                    </text>
                  </g>

                  {/* Real-time dimension extension lines when selected or dragging */}
                  {(isSelected || isDragging) && (
                    <g className="font-mono pointer-events-none">
                      {/* Line to left */}
                      <line x1={0} y1={-30} x2={x} y2={-30} stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" />
                      <line x1={0} y1={-38} x2={0} y2={-22} stroke="#38bdf8" strokeWidth="1.5" />
                      <line x1={x} y1={-38} x2={x} y2={-22} stroke="#38bdf8" strokeWidth="1.5" />
                      <rect x={x / 2 - 30} y={-42} width={60} height={20} rx={4} fill="#090d16" stroke="#38bdf8" strokeWidth="1" />
                      <text x={x / 2} y={-32} textAnchor="middle" dominantBaseline="middle" fill="#38bdf8" fontSize={10} fontWeight="bold">
                        {Math.round(distFromLeft)}
                      </text>

                      {/* Line to right */}
                      <line x1={x} y1={-30} x2={W} y2={-30} stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="3 3" />
                      <line x1={W} y1={-38} x2={W} y2={-22} stroke="#f59e0b" strokeWidth="1.5" />
                      <rect x={x + (W - x) / 2 - 30} y={-42} width={60} height={20} rx={4} fill="#090d16" stroke="#f59e0b" strokeWidth="1" />
                      <text x={x + (W - x) / 2} y={-32} textAnchor="middle" dominantBaseline="middle" fill="#f59e0b" fontSize={10} fontWeight="bold">
                        {Math.round(distFromRight)}
                      </text>
                    </g>
                  )}
                </g>
              );
            }
          })}

          {/* 4. Sashes (الضلف والزجاج) */}
          {design.sashes.map((sash, idx) => {
            const isSelected = selectedElement?.id === sash.id;
            const bayX = fw + (W - 2 * fw) * sash.xRatio;
            const bayY = fw + (H - 2 * fw) * sash.yRatio;
            const bayW = (W - 2 * fw) * sash.widthRatio;
            const bayH = (H - 2 * fw) * sash.heightRatio;

            const isWood = sash.glassType === 'wood_panel_solid' || sash.glassType === 'wood_slats';
            const isFrosted = sash.glassType === 'frosted_privacy';

            return (
              <g 
                key={sash.id} 
                className={activeTool === 'pan' ? 'pointer-events-none' : 'cursor-pointer pointer-events-auto'}
                onClick={(e) => {
                  if (activeTool === 'select') {
                    e.stopPropagation();
                    setSelectedElement({ type: 'sash', id: sash.id });
                  }
                }}
              >
                {/* Sash Profile Outer Frame */}
                {sash.type !== 'fixed' && (
                  <rect
                    x={bayX}
                    y={bayY}
                    width={bayW}
                    height={bayH}
                    fill="url(#aluHatch)"
                    stroke={isSelected ? '#fbbf24' : '#94a3b8'}
                    strokeWidth={isSelected ? 2.5 : 1.8}
                  />
                )}

                {/* Glass or Wood Infill */}
                <rect
                  x={sash.type !== 'fixed' ? bayX + sw : bayX + 4}
                  y={sash.type !== 'fixed' ? bayY + sw : bayY + 4}
                  width={Math.max(10, sash.type !== 'fixed' ? bayW - 2 * sw : bayW - 8)}
                  height={Math.max(10, sash.type !== 'fixed' ? bayH - 2 * sw : bayH - 8)}
                  fill={isWood ? '#78350f' : isFrosted ? 'url(#frostedGrad)' : 'url(#glassGrad)'}
                  stroke={isWood ? '#b45309' : '#0284c7'}
                  strokeWidth="1.2"
                />

                {/* Wood Texture Pattern Overlay */}
                {isWood && (
                  <rect
                    x={sash.type !== 'fixed' ? bayX + sw : bayX + 4}
                    y={sash.type !== 'fixed' ? bayY + sw : bayY + 4}
                    width={Math.max(10, sash.type !== 'fixed' ? bayW - 2 * sw : bayW - 8)}
                    height={Math.max(10, sash.type !== 'fixed' ? bayH - 2 * sw : bayH - 8)}
                    fill="url(#woodHatch)"
                  />
                )}

                {/* Opening Direction Technical Symbol (رموز حركة الفتح المعمارية) */}
                {sash.type === 'hinged_left' && (
                  <path
                    d={`M ${bayX + sw} ${bayY + sw} L ${bayX + bayW - sw} ${bayY + bayH / 2} L ${bayX + sw} ${bayY + bayH - sw}`}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.8"
                    strokeDasharray="6 4"
                  />
                )}
                {sash.type === 'hinged_right' && (
                  <path
                    d={`M ${bayX + bayW - sw} ${bayY + sw} L ${bayX + sw} ${bayY + bayH / 2} L ${bayX + bayW - sw} ${bayY + bayH - sw}`}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.8"
                    strokeDasharray="6 4"
                  />
                )}
                {sash.type === 'tilt_and_turn' && (
                  <>
                    <path
                      d={`M ${bayX + sw} ${bayY + sw} L ${bayX + bayW - sw} ${bayY + bayH / 2} L ${bayX + sw} ${bayY + bayH - sw}`}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="6 4"
                    />
                    <path
                      d={`M ${bayX + sw} ${bayY + bayH - sw} L ${bayX + bayW / 2} ${bayY + sw} L ${bayX + bayW - sw} ${bayY + bayH - sw}`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                  </>
                )}
                {sash.type === 'awning_top' && (
                  <path
                    d={`M ${bayX + sw} ${bayY + sw} L ${bayX + bayW / 2} ${bayY + bayH - sw} L ${bayX + bayW - sw} ${bayY + sw}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.8"
                    strokeDasharray="6 4"
                  />
                )}
                {sash.type.includes('sliding') && (
                  <g>
                    {/* Horizontal Sliding Arrows */}
                    <line
                      x1={bayX + bayW / 2 - 25}
                      y1={bayY + bayH / 2}
                      x2={bayX + bayW / 2 + 25}
                      y2={bayY + bayH / 2}
                      stroke="#10b981"
                      strokeWidth="2"
                      markerEnd="url(#arrow)"
                    />
                    <circle cx={bayX + bayW / 2} cy={bayY + bayH / 2} r="3" fill="#10b981" />
                  </g>
                )}

                {/* Sash Bay Label & Dimensions */}
                <text
                  x={bayX + bayW / 2}
                  y={bayY + bayH / 2 - (sash.type.includes('sliding') ? 22 : 8)}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fontSize={Math.max(14, Math.round((dimSizeScale === 'huge' ? 22 : dimSizeScale === 'large' ? 18 : 15) / Math.max(0.4, zoom)))}
                  fontWeight="bold"
                  fontFamily="'Cairo', sans-serif"
                  style={{ textShadow: '0 2px 5px rgba(0,0,0,0.9)' }}
                >
                  {sash.type === 'fixed' ? 'ثابت' : `ضلفة #${idx + 1}`}
                </text>
                <rect
                  x={bayX + bayW / 2 - 60}
                  y={bayY + bayH / 2 + 8}
                  width={120}
                  height={24}
                  rx="4"
                  fill="#090d16"
                  stroke="#38bdf8"
                  strokeWidth="1"
                />
                <text
                  x={bayX + bayW / 2}
                  y={bayY + bayH / 2 + 20}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#38bdf8"
                  fontSize={Math.max(12, Math.round((dimSizeScale === 'huge' ? 17 : dimSizeScale === 'large' ? 15 : 12) / Math.max(0.4, zoom)))}
                  fontWeight="bold"
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {Math.round(bayW)} × {Math.round(bayH)} mm
                </text>
              </g>
            );
          })}

          {/* 5. AutoCAD Dimension Lines (خطوط الأبعاد القياسية التفاعلية) */}
          {showDimensions && (() => {
            const fontScaleMult = dimSizeScale === 'huge' ? 1.75 : dimSizeScale === 'large' ? 1.35 : 1.0;
            const overallDimFontSize = Math.max(16 * fontScaleMult, Math.round(18 * fontScaleMult / Math.max(0.2, zoom)));
            const badgeW = Math.max(110 * fontScaleMult, Math.round(120 * fontScaleMult / Math.max(0.2, zoom)));
            const badgeH = Math.max(32 * fontScaleMult, Math.round(36 * fontScaleMult / Math.max(0.2, zoom)));

            return (
              <g className="font-mono">
                {/* Overall Width Dimension (Bottom) */}
                <line x1="0" y1={H + 50} x2={W} y2={H + 50} stroke="#f59e0b" strokeWidth="2" />
                <line x1="0" y1={H + 15} x2="0" y2={H + 70} stroke="#f59e0b" strokeWidth="1.5" />
                <line x1={W} y1={H + 15} x2={W} y2={H + 70} stroke="#f59e0b" strokeWidth="1.5" />
                <circle cx="0" cy={H + 50} r="4" fill="#f59e0b" />
                <circle cx={W} cy={H + 50} r="4" fill="#f59e0b" />
                
                {/* Clickable Width Badge */}
                <g 
                  className="cursor-pointer pointer-events-auto group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingDim('width');
                    setTempDimValue(String(W));
                  }}
                >
                  <rect 
                    x={W / 2 - badgeW / 2} 
                    y={H + 50 - badgeH / 2} 
                    width={badgeW} 
                    height={badgeH} 
                    rx="6" 
                    fill="#090d16" 
                    stroke="#f59e0b" 
                    strokeWidth="2" 
                    className="transition hover:fill-amber-950/80 hover:stroke-amber-400"
                  />
                  <text 
                    x={W / 2} 
                    y={H + 50} 
                    textAnchor="middle" 
                    dominantBaseline="middle"
                    fill="#fbbf24" 
                    fontSize={overallDimFontSize} 
                    fontWeight="bold"
                  >
                    ✏️ {W} mm
                  </text>
                </g>

                {/* Overall Height Dimension (Right side) */}
                <line x1={W + 55} y1="0" x2={W + 55} y2={H} stroke="#f59e0b" strokeWidth="2" />
                <line x1={W + 15} y1="0" x2={W + 75} y2="0" stroke="#f59e0b" strokeWidth="1.5" />
                <line x1={W + 15} y1={H} x2={W + 75} y2={H} stroke="#f59e0b" strokeWidth="1.5" />
                <circle cx={W + 55} cy="0" r="4" fill="#f59e0b" />
                <circle cx={W + 55} cy={H} r="4" fill="#f59e0b" />

                {/* Clickable Height Badge */}
                <g 
                  className="cursor-pointer pointer-events-auto group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingDim('height');
                    setTempDimValue(String(H));
                  }}
                >
                  <rect 
                    x={W + 55 - badgeW / 2} 
                    y={H / 2 - badgeH / 2} 
                    width={badgeW} 
                    height={badgeH} 
                    rx="6" 
                    fill="#090d16" 
                    stroke="#f59e0b" 
                    strokeWidth="2" 
                    className="transition hover:fill-amber-950/80 hover:stroke-amber-400"
                  />
                  <text 
                    x={W + 55} 
                    y={H / 2} 
                    textAnchor="middle" 
                    dominantBaseline="middle" 
                    fill="#fbbf24" 
                    fontSize={overallDimFontSize} 
                    fontWeight="bold"
                  >
                    ✏️ {H} mm
                  </text>
                </g>

                {/* Profile Frame Width callout */}
                <text x={fw / 2} y={-10} textAnchor="middle" fill="#94a3b8" fontSize={overallDimFontSize * 0.75} fontWeight="bold">
                  {fw}mm
                </text>
              </g>
            );
          })()}
          </g>
        </svg>

        {/* Direct Dimension Edit Modal / Popover right on the blueprint */}
        {editingDim && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm z-30 flex items-center justify-center p-4">
            <div className="bg-slate-900 border-2 border-amber-500/80 rounded-2xl p-5 shadow-2xl w-full max-w-sm text-right space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="font-bold text-amber-400 flex items-center gap-1.5 text-sm">
                  <Pencil className="w-4 h-4" />
                  {editingDim === 'width' ? 'كتابة وتعديل العرض الإجمالي مباشرة' : 'كتابة وتعديل الارتفاع الإجمالي مباشرة'}
                </span>
                <button 
                  onClick={() => setEditingDim(null)} 
                  className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800"
                >
                  ✕
                </button>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  أدخل القياس بالمليمتر (مم):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={tempDimValue}
                    onChange={(e) => setTempDimValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveDirectDimension(editingDim);
                      if (e.key === 'Escape') setEditingDim(null);
                    }}
                    autoFocus
                    className="flex-1 bg-slate-950 border-2 border-amber-500 rounded-xl px-4 py-2.5 text-amber-300 font-mono text-xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-amber-400"
                    placeholder="مثال: 1200"
                    step="10"
                    min="300"
                    max="8000"
                  />
                  <span className="text-slate-400 font-bold text-sm">مم</span>
                </div>
              </div>

              {/* Quick Presets */}
              <div>
                <label className="block text-[11px] text-slate-400 mb-1.5">مقاسات سريعة شائعة:</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(editingDim === 'width' 
                    ? [800, 1000, 1200, 1400, 1600, 1800, 2000, 2400] 
                    : [1000, 1200, 1400, 1600, 1800, 2000, 2100, 2400]
                  ).map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTempDimValue(String(preset))}
                      className={`py-1 rounded-lg text-xs font-mono font-bold transition border ${tempDimValue === String(preset) ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'}`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleSaveDirectDimension(editingDim)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl transition shadow-lg shadow-amber-500/20 text-xs"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>تطبيق القياس فورا</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingDim(null)}
                  className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition text-xs font-medium"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Floating Inspector Panel when element selected */}
        {selectedElement && (
          <div className="absolute bottom-12 right-2 sm:right-4 bg-slate-900/95 backdrop-blur-md p-4 rounded-xl border border-slate-700 shadow-2xl text-xs w-80 z-20 max-h-[calc(100%-70px)] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <span className="font-bold text-amber-400">
                {selectedElement.type === 'sash' && 'خصائص الضلفة المحددة'}
                {selectedElement.type === 'mullion' && 'خصائص القاطع T والمسافات عن الأضلاع'}
                {selectedElement.type === 'frame' && 'خصائص الحلق الرئيسي'}
              </span>
              <button
                onClick={() => setSelectedElement(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {selectedElement.type === 'sash' && currentSash && (
              <div className="space-y-3">
                <div>
                  <label className="text-slate-400 block mb-1">نوع حركة الفتح:</label>
                  <select
                    value={currentSash.type}
                    onChange={(e) => handleUpdateSashOpening(currentSash.id, e.target.value as OpeningType)}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white"
                  >
                    <option value="fixed">ثابت (Fixed)</option>
                    <option value="hinged_left">مفصلي يفتح يسار</option>
                    <option value="hinged_right">مفصلي يفتح يمين</option>
                    <option value="sliding_2panel">سحاب ضلفتين (Sliding)</option>
                    <option value="tilt_and_turn">قلاب ومفصلي (Tilt & Turn)</option>
                    <option value="awning_top">قلاب علوي (Awning)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">نوع الحشوة / الزجاج:</label>
                  <select
                    value={currentSash.glassType}
                    onChange={(e) => handleUpdateSashGlass(currentSash.id, e.target.value as GlassType)}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1.5 text-white"
                  >
                    <option value="clear_double">زجاج دبل عازل (Double Glazed)</option>
                    <option value="clear_single">زجاج مفرد شفاف (Single 6mm)</option>
                    <option value="tinted_reflective_blue">زجاج عاكس أزرق (Reflective Blue)</option>
                    <option value="tinted_reflective_grey">زجاج عاكس رمادي (Reflective Grey)</option>
                    <option value="frosted_privacy">زجاج مثلج / رملي (Frosted Privacy)</option>
                    <option value="wood_panel_solid">حشوة خشبية صلبة (Solid Panel)</option>
                    <option value="wood_slats">شرائح خشبية ديكورية (Slats)</option>
                  </select>
                </div>

                <div className="pt-2 border-t border-slate-800 flex justify-between text-slate-400">
                  <span>المقاس التقريبي:</span>
                  <span className="font-mono text-white">
                    {Math.round((W - 2 * fw) * currentSash.widthRatio)} × {Math.round((H - 2 * fw) * currentSash.heightRatio)} مم
                  </span>
                </div>

                {/* Sash Reorder & Action Buttons */}
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveSash(currentSash.id, 'up')}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="تقديم في الترتيب"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSash(currentSash.id, 'down')}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="تأخير في الترتيب"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateSash(currentSash.id)}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300"
                      title="تكرار الضلفة (Ctrl+D)"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteSash(currentSash.id)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-950/70 border border-red-800 text-red-300 hover:bg-red-900 transition text-[11px]"
                    title="حذف هذه الضلفة (Delete)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            )}

            {selectedElement.type === 'mullion' && (() => {
              const mul = design.mullions.find(m => m.id === selectedElement.id);
              if (!mul) return null;

              return (
                <div className="space-y-3.5">
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-2">
                    <div className="font-bold text-slate-200 flex items-center justify-between">
                      <span>تحديد موقع وبعد القاطع:</span>
                      <span className="text-[10px] text-amber-400 font-mono">
                        {mul.orientation === 'horizontal' ? 'قاطع أفقي' : 'قاطع رأسي'}
                      </span>
                    </div>

                    {mul.orientation === 'horizontal' ? (
                      <div className="space-y-2">
                        {/* Distance from bottom sill */}
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-slate-400 text-[11px] shrink-0">البعد عن الضلع السفلي (الجلسة):</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={Math.round(H - mul.positionMm)}
                              onChange={(e) => {
                                const distBottom = parseInt(e.target.value, 10);
                                if (!isNaN(distBottom)) {
                                  const newPos = Math.max(fw + 80, Math.min(H - fw - 80, H - distBottom));
                                  updateMullionPosition(mul.id, newPos);
                                }
                              }}
                              className="w-18 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-center font-mono text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                              step="10"
                            />
                            <span className="text-slate-500 font-mono text-[10px]">مم</span>
                          </div>
                        </div>

                        {/* Distance from top edge */}
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-slate-400 text-[11px] shrink-0">البعد عن الضلع العلوي:</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={Math.round(mul.positionMm)}
                              onChange={(e) => {
                                const distTop = parseInt(e.target.value, 10);
                                if (!isNaN(distTop)) {
                                  const newPos = Math.max(fw + 80, Math.min(H - fw - 80, distTop));
                                  updateMullionPosition(mul.id, newPos);
                                }
                              }}
                              className="w-18 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-center font-mono text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                              step="10"
                            />
                            <span className="text-slate-500 font-mono text-[10px]">مم</span>
                          </div>
                        </div>

                        {/* Quick Presets for Transom */}
                        <div className="pt-1">
                          <span className="text-[10px] text-slate-500 block mb-1">أوضاع قياسية سريعة:</span>
                          <div className="grid grid-cols-2 gap-1 text-[10px]">
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, H - 900)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              جلسة 900 مم (قياسي)
                            </button>
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, H - 1000)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              جلسة 1000 مم
                            </button>
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, Math.round(H / 2))}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              في المنتصف (50%)
                            </button>
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, 400)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              علوية 400 مم
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {/* Distance from left edge */}
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-slate-400 text-[11px] shrink-0">البعد عن الضلع الأيسر:</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={Math.round(mul.positionMm)}
                              onChange={(e) => {
                                const distLeft = parseInt(e.target.value, 10);
                                if (!isNaN(distLeft)) {
                                  const newPos = Math.max(fw + 80, Math.min(W - fw - 80, distLeft));
                                  updateMullionPosition(mul.id, newPos);
                                }
                              }}
                              className="w-18 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-center font-mono text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                              step="10"
                            />
                            <span className="text-slate-500 font-mono text-[10px]">مم</span>
                          </div>
                        </div>

                        {/* Distance from right edge */}
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-slate-400 text-[11px] shrink-0">البعد عن الضلع الأيمن:</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={Math.round(W - mul.positionMm)}
                              onChange={(e) => {
                                const distRight = parseInt(e.target.value, 10);
                                if (!isNaN(distRight)) {
                                  const newPos = Math.max(fw + 80, Math.min(W - fw - 80, W - distRight));
                                  updateMullionPosition(mul.id, newPos);
                                }
                              }}
                              className="w-18 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-center font-mono text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                              step="10"
                            />
                            <span className="text-slate-500 font-mono text-[10px]">مم</span>
                          </div>
                        </div>

                        {/* Quick Presets for Vertical Mullion */}
                        <div className="pt-1">
                          <span className="text-[10px] text-slate-500 block mb-1">أوضاع قياسية سريعة:</span>
                          <div className="grid grid-cols-2 gap-1 text-[10px]">
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, Math.round(W / 2))}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              في المنتصف (50%)
                            </button>
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, Math.round(W / 3))}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              ثلث العرض (33%)
                            </button>
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, 500)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              500 مم من اليسار
                            </button>
                            <button
                              type="button"
                              onClick={() => updateMullionPosition(mul.id, W - 500)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                            >
                              500 مم من اليمين
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveMullion(mul.id, 'up')}
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                        title="تقديم القاطع في الترتيب"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveMullion(mul.id, 'down')}
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                        title="تأخير القاطع في الترتيب"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateMullion(mul.id)}
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300"
                        title="تكرار القاطع (Ctrl+D)"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteMullion(selectedElement.id)}
                      className="flex items-center gap-1.5 py-1.5 px-3 bg-red-950/70 border border-red-800 text-red-300 hover:bg-red-900 rounded font-medium transition text-xs"
                      title="حذف هذا القاطع (Delete)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف القاطع</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {selectedElement.type === 'frame' && (
              <div className="space-y-2 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">نظام البروفيل:</span>
                  <span className="font-medium">{spec.series}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">عرض الحلق:</span>
                  <span className="font-mono">{fw} مم</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">عمق الحلق:</span>
                  <span className="font-mono">{spec.frameDepth} مم</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">وزن المتر:</span>
                  <span className="font-mono">{spec.weightPerMeterKg} كغ/م</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CAD Bottom Status Bar & Instructions */}
        {showInstructions && (
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none z-10 select-none">
            <div className="flex items-center gap-3 bg-slate-900/90 backdrop-blur px-2.5 py-1 rounded-lg border border-slate-800 text-[11px] font-mono text-slate-400 shadow pointer-events-auto">
              <div>
                <span className="text-slate-500">X:</span> <span className="text-amber-400">{cursorPos.x}</span>
              </div>
              <div>
                <span className="text-slate-500">Y:</span> <span className="text-amber-400">{cursorPos.y}</span> mm
              </div>
              <div className="h-3 w-px bg-slate-700" />
              <div>
                <span className="text-slate-500">ZOOM:</span> <span className="text-cyan-400">{Math.round(zoom * 100)}%</span>
              </div>
              <div className="h-3 w-px bg-slate-700 hidden sm:block" />
              <div className="text-slate-300 hidden sm:block truncate max-w-[150px]">
                {spec.nameAr}
              </div>
            </div>

            <div className="hidden lg:flex items-center gap-2 bg-slate-900/90 backdrop-blur px-3 py-1 rounded-lg border border-slate-800 text-[11px] text-slate-300 shadow pointer-events-auto">
              <span className="text-amber-400 font-bold">💡 إرشاد:</span>
              <span>استخدم أداة التحديد (السهم) للنقر على أي ضلفة لتعديلها، أو التحريك للسحب، أو زري الفصل T للتقسيم.</span>
            </div>
          </div>
        )}
      </div>

      {/* Live 3D Preview Split View Pane */}
      {preview3DMode === 'split' && (
        <div className="w-full md:w-1/2 min-h-[300px] md:min-h-0 md:h-full border-t md:border-t-0 md:border-r border-slate-800 flex flex-col bg-slate-950 shrink-0">
          <Viewer3D
            design={design}
            onUpdateDesign={onUpdateDesign}
            compact={true}
            onClosePreview={() => setPreview3DMode('none')}
            onExpandToFullTab={() => onNavigateToTab?.('3d')}
          />
        </div>
      )}
      </div>

      {/* Floating 3D PiP Preview Window */}
      {preview3DMode === 'floating' && (
        <div className="absolute top-12 left-4 w-80 sm:w-96 h-72 sm:h-80 shadow-2xl rounded-xl z-30 border border-amber-500/40 bg-slate-950 overflow-hidden flex flex-col animate-in fade-in">
          <Viewer3D
            design={design}
            onUpdateDesign={onUpdateDesign}
            compact={true}
            onClosePreview={() => setPreview3DMode('none')}
            onExpandToFullTab={() => onNavigateToTab?.('3d')}
          />
        </div>
      )}
    </div>
  );
};
