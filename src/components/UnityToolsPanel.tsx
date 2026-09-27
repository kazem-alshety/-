import React, { useState } from 'react';
import * as THREE from 'three';
import { 
  DoorWindowDesign, 
  MullionDivider, 
  SashConfig, 
  OpeningType, 
  GlassType, 
  UnityTransformMode, 
  UnityShadingMode, 
  PrecisionMode, 
  GenerationEngineConfig,
  SelectedPartItem
} from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { 
  Box, 
  Layers, 
  Sliders, 
  Trash2, 
  Copy, 
  Plus, 
  ArrowUp, 
  ArrowDown, 
  Eye, 
  EyeOff, 
  Maximize2, 
  Move, 
  RotateCw, 
  Scale, 
  Compass, 
  ShieldCheck, 
  Cpu, 
  Download, 
  Sparkles, 
  Check, 
  ChevronRight, 
  ChevronDown, 
  Search, 
  FileCode, 
  Zap, 
  Flame, 
  Lock, 
  Unlock,
  Wrench,
  Grid
} from 'lucide-react';
import { exportToUnityGLTF, exportUnityMetadataPackage } from '../utils/unityExporter';
import { generateDXF } from '../utils/dxfExporter';

interface UnityToolsPanelProps {
  design: DoorWindowDesign;
  onUpdateDesign: (updated: DoorWindowDesign) => void;
  selectedPart: SelectedPartItem | null;
  onSelectPart: (part: SelectedPartItem | null) => void;
  transformMode: UnityTransformMode;
  onChangeTransformMode: (mode: UnityTransformMode) => void;
  transformSpace: 'world' | 'local';
  onChangeTransformSpace: (space: 'world' | 'local') => void;
  shadingMode: UnityShadingMode;
  onChangeShadingMode: (mode: UnityShadingMode) => void;
  gridSnapMm: number;
  onChangeGridSnap: (snapMm: number) => void;
  engineConfig: GenerationEngineConfig;
  onChangeEngineConfig: (config: GenerationEngineConfig) => void;
  onCaptureUltraHD: (resolution: '4k' | '8k') => void;
  onResetCameraView?: (view: 'front' | 'top' | 'side' | 'perspective') => void;
  sceneRefObj?: THREE.Object3D | null;
  onCollapse?: () => void;
  isFloating?: boolean;
  onToggleFloating?: () => void;
}

export const UnityToolsPanel: React.FC<UnityToolsPanelProps> = ({
  design,
  onUpdateDesign,
  selectedPart,
  onSelectPart,
  transformMode,
  onChangeTransformMode,
  transformSpace,
  onChangeTransformSpace,
  shadingMode,
  onChangeShadingMode,
  gridSnapMm,
  onChangeGridSnap,
  engineConfig,
  onChangeEngineConfig,
  onCaptureUltraHD,
  onResetCameraView,
  sceneRefObj,
  onCollapse,
  isFloating,
  onToggleFloating,
}) => {
  const [activeTab, setActiveTab] = useState<'hierarchy' | 'inspector' | 'engine'>('hierarchy');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedNodes, setExpandedNodes] = useState<{ [key: string]: boolean }>({
    root: true,
    frame: true,
    mullions: true,
    sashes: true,
    hardware: false,
  });
  const [isExportingUnity, setIsExportingUnity] = useState(false);

  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const W = design.overallWidthMm;
  const H = design.overallHeightMm;
  const fw = spec.frameWidth;

  const toggleNode = (nodeKey: string) => {
    setExpandedNodes(prev => ({ ...prev, [nodeKey]: !prev[nodeKey] }));
  };

  // ----------------------------------------------------
  // Reordering, Deleting, and Adding Parts
  // ----------------------------------------------------
  const handleMoveMullion = (id: string, direction: 'up' | 'down') => {
    const idx = design.mullions.findIndex(m => m.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= design.mullions.length) return;

    const newMullions = [...design.mullions];
    const [moved] = newMullions.splice(idx, 1);
    newMullions.splice(targetIdx, 0, moved);

    onUpdateDesign({
      ...design,
      mullions: newMullions,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteMullion = (id: string) => {
    if (selectedPart?.id === id) onSelectPart(null);
    onUpdateDesign({
      ...design,
      mullions: design.mullions.filter(m => m.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDuplicateMullion = (id: string) => {
    const orig = design.mullions.find(m => m.id === id);
    if (!orig) return;
    const offset = orig.orientation === 'horizontal' ? 120 : 120;
    const duplicated: MullionDivider = {
      ...orig,
      id: `mul_${Date.now()}`,
      positionMm: Math.min(
        orig.orientation === 'horizontal' ? H - fw - 50 : W - fw - 50,
        orig.positionMm + offset
      ),
    };
    onUpdateDesign({
      ...design,
      mullions: [...design.mullions, duplicated],
      updatedAt: new Date().toISOString(),
    });
    onSelectPart({
      id: duplicated.id,
      type: 'mullion',
      nameAr: orig.orientation === 'horizontal' ? 'قاطع أفقي (مكرر)' : 'قاطع عمودي (مكرر)',
    });
  };

  const handleAddMullion = (orientation: 'horizontal' | 'vertical') => {
    const newMul: MullionDivider = {
      id: `mul_${Date.now()}`,
      orientation,
      positionMm: orientation === 'horizontal' ? Math.round(H / 2) : Math.round(W / 2),
      thicknessMm: spec.mullionWidth || 50,
    };
    onUpdateDesign({
      ...design,
      mullions: [...design.mullions, newMul],
      updatedAt: new Date().toISOString(),
    });
    onSelectPart({
      id: newMul.id,
      type: 'mullion',
      nameAr: orientation === 'horizontal' ? 'قاطع أفقي جديد' : 'قاطع عمودي جديد',
    });
  };

  const handleMoveSash = (id: string, direction: 'up' | 'down') => {
    const idx = design.sashes.findIndex(s => s.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= design.sashes.length) return;

    const newSashes = [...design.sashes];
    const [moved] = newSashes.splice(idx, 1);
    newSashes.splice(targetIdx, 0, moved);

    onUpdateDesign({
      ...design,
      sashes: newSashes,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteSash = (id: string) => {
    if (design.sashes.length <= 1) {
      return;
    }
    if (selectedPart?.id === id) onSelectPart(null);
    onUpdateDesign({
      ...design,
      sashes: design.sashes.filter(s => s.id !== id),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDuplicateSash = (id: string) => {
    const orig = design.sashes.find(s => s.id === id);
    if (!orig) return;
    const duplicated: SashConfig = {
      ...orig,
      id: `sash_${Date.now()}`,
      xRatio: Math.min(0.6, orig.xRatio + 0.1),
    };
    onUpdateDesign({
      ...design,
      sashes: [...design.sashes, duplicated],
      updatedAt: new Date().toISOString(),
    });
    onSelectPart({
      id: duplicated.id,
      type: 'sash',
      nameAr: `ضلفة مكررة (${orig.type})`,
    });
  };

  const handleAddSash = (type: OpeningType = 'fixed') => {
    const newSash: SashConfig = {
      id: `sash_${Date.now()}`,
      type,
      xRatio: 0,
      yRatio: 0,
      widthRatio: 0.5,
      heightRatio: 1.0,
      glassType: 'clear_double',
      isOpen: false,
      openAngle: 0,
    };
    onUpdateDesign({
      ...design,
      sashes: [...design.sashes, newSash],
      updatedAt: new Date().toISOString(),
    });
    onSelectPart({
      id: newSash.id,
      type: 'sash',
      nameAr: `ضلفة جديدة (${type})`,
    });
  };

  // ----------------------------------------------------
  // Export Unity Package handler
  // ----------------------------------------------------
  const handleExportToUnity = async () => {
    try {
      setIsExportingUnity(true);
      if (sceneRefObj) {
        await exportToUnityGLTF(sceneRefObj, design, true);
      }
      exportUnityMetadataPackage(design);
    } catch (err) {
      console.error('Unity Export failed:', err);
    } finally {
      setIsExportingUnity(false);
    }
  };

  // Direct DXF export handler
  const handleExportDXF = () => {
    const dxfString = generateDXF(design);
    const blob = new Blob([dxfString], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${design.nameAr || 'cad_design'}_Precision.dxf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Selected item lookup
  const currentMullion = selectedPart?.type === 'mullion' 
    ? design.mullions.find(m => m.id === selectedPart.id) 
    : null;

  const currentSash = selectedPart?.type === 'sash'
    ? design.sashes.find(s => s.id === selectedPart.id)
    : null;

  return (
    <div className={`flex flex-col text-slate-200 select-none text-xs font-['Cairo',sans-serif] ${
      isFloating 
        ? 'h-[calc(100%-2rem)] max-h-[720px] bg-slate-900/95 backdrop-blur-xl border border-slate-700 rounded-2xl shadow-2xl w-80 sm:w-88 overflow-hidden z-20' 
        : 'h-full bg-slate-900 border-l border-slate-800 w-80 shrink-0'
    }`}>
      {/* Unity Engine Header Bar */}
      <div className="bg-slate-950 px-3 py-2 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-sm">
            <Box className="w-3.5 h-3.5 text-slate-950 font-black" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-slate-100 text-[11px] leading-tight flex items-center gap-1">
              <span>محرك Unity 3D الهندسي</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-400 font-mono">v2026.4</span>
            </span>
            <span className="text-[9px] text-slate-400">إدارة الأجزاء والتحكم التفاعلي بالجيومتري</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Snap indicator */}
          <div className="flex items-center gap-1 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 text-[10px] text-amber-400 font-mono">
            <Grid className="w-3 h-3 text-slate-500" />
            <span>{gridSnapMm > 0 ? `${gridSnapMm}مم` : 'حر'}</span>
          </div>

          {onToggleFloating && (
            <button
              type="button"
              onClick={onToggleFloating}
              title={isFloating ? 'تثبيت اللوحة في الجانب (Dock)' : 'تحويل اللوحة إلى نافذة عائمة منسدلة (Float)'}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
          )}

          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              title="تصغير وإسدال القائمة لتوسيع مساحة الشاشة ثلاثية الأبعاد"
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-amber-300 font-bold transition flex items-center gap-0.5"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Unity Tools Bar (Transform Mode & Space & Shading) */}
      <div className="bg-slate-950/80 px-2.5 py-1.5 border-b border-slate-800 flex items-center justify-between gap-1 overflow-x-auto">
        {/* Transform Mode buttons [W, E, R] */}
        <div className="flex items-center bg-slate-900 rounded p-0.5 border border-slate-800">
          <button
            onClick={() => onChangeTransformMode('translate')}
            title="أداة التحريك [W] Move Gizmo"
            className={`px-2 py-1 rounded flex items-center gap-1 transition ${transformMode === 'translate' ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <Move className="w-3 h-3" />
            <span className="text-[10px] font-mono">W</span>
          </button>
          <button
            onClick={() => onChangeTransformMode('rotate')}
            title="أداة التدوير [E] Rotate Gizmo"
            className={`px-2 py-1 rounded flex items-center gap-1 transition ${transformMode === 'rotate' ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <RotateCw className="w-3 h-3" />
            <span className="text-[10px] font-mono">E</span>
          </button>
          <button
            onClick={() => onChangeTransformMode('scale')}
            title="أداة التحجيم [R] Scale Gizmo"
            className={`px-2 py-1 rounded flex items-center gap-1 transition ${transformMode === 'scale' ? 'bg-amber-500 text-slate-950 font-bold shadow' : 'text-slate-400 hover:text-white'}`}
          >
            <Scale className="w-3 h-3" />
            <span className="text-[10px] font-mono">R</span>
          </button>
        </div>

        {/* Global / Local Coordinate Space */}
        <button
          onClick={() => onChangeTransformSpace(transformSpace === 'world' ? 'local' : 'world')}
          title="فضاء التحويل العالمي أو المحلي"
          className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 flex items-center gap-1 text-[10px] font-mono transition"
        >
          <Compass className="w-3 h-3 text-cyan-400" />
          <span>{transformSpace === 'world' ? 'World' : 'Local'}</span>
        </button>

        {/* Shading mode */}
        <select
          value={shadingMode}
          onChange={(e) => onChangeShadingMode(e.target.value as UnityShadingMode)}
          className="bg-slate-900 border border-slate-800 rounded px-1.5 py-1 text-[10px] text-slate-300 focus:outline-none focus:border-amber-400"
          title="نمط التظليل في Viewport"
        >
          <option value="shaded">PBR مظلل</option>
          <option value="wireframe">شبكي Wire</option>
          <option value="shaded_wireframe">مظلل + شبكي</option>
          <option value="albedo">ألوان Albedo</option>
        </select>
      </div>

      {/* Main Tabs Header */}
      <div className="flex border-b border-slate-800 bg-slate-950/50">
        <button
          onClick={() => setActiveTab('hierarchy')}
          className={`flex-1 py-2 text-center font-bold text-[11px] flex items-center justify-center gap-1.5 transition border-b-2 ${activeTab === 'hierarchy' ? 'border-amber-500 text-amber-400 bg-slate-900/80' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>شجرة العناصر ({design.mullions.length + design.sashes.length + 4})</span>
        </button>

        <button
          onClick={() => setActiveTab('inspector')}
          className={`flex-1 py-2 text-center font-bold text-[11px] flex items-center justify-center gap-1.5 transition border-b-2 ${activeTab === 'inspector' ? 'border-amber-500 text-amber-400 bg-slate-900/80' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>مفتش الخصائص</span>
          {selectedPart && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
        </button>

        <button
          onClick={() => setActiveTab('engine')}
          className={`flex-1 py-2 text-center font-bold text-[11px] flex items-center justify-center gap-1.5 transition border-b-2 ${activeTab === 'engine' ? 'border-amber-500 text-amber-400 bg-slate-900/80' : 'border-transparent text-slate-400 hover:text-slate-200'}`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span>محرك التوليد</span>
          <span className="text-[9px] px-1 rounded bg-cyan-500/20 text-cyan-400 font-mono">دقة فائقة</span>
        </button>
      </div>

      {/* Tab 1: Hierarchy Tree View */}
      {activeTab === 'hierarchy' && (
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {/* Quick Add and Search Bar */}
          <div className="space-y-1.5">
            <div className="relative">
              <input
                type="text"
                placeholder="بحث في عناصر المشهد..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1 pr-7 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute right-2 top-1.5" />
            </div>

            {/* Quick Add Component Buttons */}
            <div className="grid grid-cols-3 gap-1 text-[10px]">
              <button
                onClick={() => handleAddMullion('horizontal')}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center gap-1 transition"
                title="إضافة قاطع T أفقي"
              >
                <Plus className="w-3 h-3 text-amber-400" />
                <span>+ قاطع أفقي</span>
              </button>
              <button
                onClick={() => handleAddMullion('vertical')}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center gap-1 transition"
                title="إضافة قاطع T رأسي"
              >
                <Plus className="w-3 h-3 text-amber-400" />
                <span>+ قاطع رأسي</span>
              </button>
              <button
                onClick={() => handleAddSash('hinged_right')}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center gap-1 transition"
                title="إضافة ضلفة فتح جديدة"
              >
                <Plus className="w-3 h-3 text-cyan-400" />
                <span>+ ضلفة فتح</span>
              </button>
            </div>
          </div>

          {/* Tree hierarchy container */}
          <div className="bg-slate-950/60 rounded-lg border border-slate-800/80 p-1.5 space-y-1">
            {/* Root Node */}
            <div className="flex items-center gap-1 text-slate-300 font-bold py-1 px-1.5 rounded hover:bg-slate-900/80 cursor-pointer">
              <button onClick={() => toggleNode('root')} className="p-0.5 text-slate-500 hover:text-slate-300">
                {expandedNodes.root ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              <Box className="w-3.5 h-3.5 text-amber-400" />
              <span className="truncate flex-1">{design.nameAr}</span>
              <span className="text-[9px] font-mono text-slate-500">{W}×{H} مم</span>
            </div>

            {expandedNodes.root && (
              <div className="mr-3 border-r border-slate-800/80 pr-1.5 space-y-1.5">
                {/* 1. Outer Frame Group */}
                <div>
                  <div 
                    onClick={() => toggleNode('frame')}
                    className="flex items-center justify-between py-1 px-1 rounded hover:bg-slate-900 cursor-pointer text-slate-400 hover:text-slate-200 font-semibold"
                  >
                    <div className="flex items-center gap-1">
                      {expandedNodes.frame ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      <span className="text-amber-400 font-bold">الحلق الخارجي (Frame 45°)</span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500">4 قطع</span>
                  </div>

                  {expandedNodes.frame && (
                    <div className="mr-2 space-y-0.5 mt-0.5">
                      {[
                        { id: 'frame_top', name: 'العارض العلوي (Top)', dim: `${W} مم @ 45°` },
                        { id: 'frame_bottom', name: 'الجلسة السفلية (Sill)', dim: `${W} مم @ 45°` },
                        { id: 'frame_left', name: 'القائم الأيسر (Left Jamb)', dim: `${H} مم @ 45°` },
                        { id: 'frame_right', name: 'القائم الأيمن (Right Jamb)', dim: `${H} مم @ 45°` },
                      ].map((item) => {
                        const isSel = selectedPart?.id === item.id;
                        return (
                          <div
                            key={item.id}
                            onClick={() => onSelectPart({ id: item.id, type: 'frame', nameAr: item.name })}
                            className={`flex items-center justify-between py-1 px-2 rounded cursor-pointer transition ${isSel ? 'bg-amber-500 text-slate-950 font-bold shadow-sm' : 'hover:bg-slate-900 text-slate-300'}`}
                          >
                            <span className="truncate">{item.name}</span>
                            <span className={`text-[9px] font-mono ${isSel ? 'text-slate-900' : 'text-slate-500'}`}>{item.dim}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. Mullions & Transoms Group */}
                <div>
                  <div 
                    onClick={() => toggleNode('mullions')}
                    className="flex items-center justify-between py-1 px-1 rounded hover:bg-slate-900 cursor-pointer text-slate-400 hover:text-slate-200 font-semibold"
                  >
                    <div className="flex items-center gap-1">
                      {expandedNodes.mullions ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      <span className="text-cyan-400 font-bold">القواطع T-Mullions ({design.mullions.length})</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddMullion('horizontal');
                      }}
                      className="text-amber-400 hover:text-amber-300 p-0.5 rounded"
                      title="إضافة قاطع"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {expandedNodes.mullions && (
                    <div className="mr-2 space-y-1 mt-0.5">
                      {design.mullions.length === 0 ? (
                        <div className="text-[10px] text-slate-500 italic py-1 px-2">لا توجد قواطع داخلية مضافة</div>
                      ) : (
                        design.mullions.map((mul, idx) => {
                          const isSel = selectedPart?.id === mul.id;
                          return (
                            <div
                              key={mul.id}
                              onClick={() => onSelectPart({
                                id: mul.id,
                                type: 'mullion',
                                nameAr: mul.orientation === 'horizontal' ? `قاطع أفقي #${idx + 1}` : `قاطع عمودي #${idx + 1}`,
                              })}
                              className={`group flex items-center justify-between py-1 px-1.5 rounded transition cursor-pointer border ${isSel ? 'bg-amber-500/20 border-amber-500/80 text-amber-200 font-bold' : 'bg-slate-900/60 border-slate-800 hover:bg-slate-900 text-slate-300'}`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="w-4 h-4 rounded bg-slate-800 text-[9px] font-mono text-slate-400 flex items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
                                <div className="flex flex-col min-w-0">
                                  <span className="truncate text-[11px]">
                                    {mul.orientation === 'horizontal' ? 'قاطع أفقي' : 'قاطع عمودي'}
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-400">
                                    موقع: {Math.round(mul.positionMm)} مم (سماكة {mul.thicknessMm} مم)
                                  </span>
                                </div>
                              </div>

                              {/* Reorder and Delete Actions */}
                              <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                {/* Move Up */}
                                <button
                                  onClick={() => handleMoveMullion(mul.id, 'up')}
                                  disabled={idx === 0}
                                  title="تقديم للأعلى في الترتيب"
                                  className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-20 hover:bg-slate-800 transition"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                {/* Move Down */}
                                <button
                                  onClick={() => handleMoveMullion(mul.id, 'down')}
                                  disabled={idx === design.mullions.length - 1}
                                  title="تأخير للأسفل في الترتيب"
                                  className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-20 hover:bg-slate-800 transition"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                {/* Duplicate */}
                                <button
                                  onClick={() => handleDuplicateMullion(mul.id)}
                                  title="تكرار القاطع"
                                  className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                {/* Delete */}
                                <button
                                  onClick={() => handleDeleteMullion(mul.id)}
                                  title="حذف القاطع"
                                  className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Sashes & Openings Group */}
                <div>
                  <div 
                    onClick={() => toggleNode('sashes')}
                    className="flex items-center justify-between py-1 px-1 rounded hover:bg-slate-900 cursor-pointer text-slate-400 hover:text-slate-200 font-semibold"
                  >
                    <div className="flex items-center gap-1">
                      {expandedNodes.sashes ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      <span className="text-emerald-400 font-bold">الضلف والفتحات ({design.sashes.length})</span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAddSash('fixed');
                      }}
                      className="text-amber-400 hover:text-amber-300 p-0.5 rounded"
                      title="إضافة ضلفة"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {expandedNodes.sashes && (
                    <div className="mr-2 space-y-1 mt-0.5">
                      {design.sashes.map((sash, idx) => {
                        const isSel = selectedPart?.id === sash.id;
                        const approxW = Math.round((W - 2 * fw) * sash.widthRatio);
                        const approxH = Math.round((H - 2 * fw) * sash.heightRatio);

                        const typeLabel = 
                          sash.type === 'fixed' ? 'ثابت' :
                          sash.type === 'hinged_left' ? 'مفصلي يسار' :
                          sash.type === 'hinged_right' ? 'مفصلي يمين' :
                          sash.type === 'sliding_2panel' ? 'سحاب ضلفتين' :
                          sash.type === 'tilt_and_turn' ? 'قلاب ومفصلي' :
                          sash.type === 'awning_top' ? 'قلاب علوي' : 'دبل فرنسي';

                        return (
                          <div
                            key={sash.id}
                            onClick={() => onSelectPart({
                              id: sash.id,
                              type: 'sash',
                              nameAr: `ضلفة #${idx + 1} (${typeLabel})`,
                            })}
                            className={`group flex items-center justify-between py-1 px-1.5 rounded transition cursor-pointer border ${isSel ? 'bg-amber-500/20 border-amber-500/80 text-amber-200 font-bold' : 'bg-slate-900/60 border-slate-800 hover:bg-slate-900 text-slate-300'}`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="w-4 h-4 rounded bg-slate-800 text-[9px] font-mono text-slate-400 flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <div className="flex flex-col min-w-0">
                                <span className="truncate text-[11px]">
                                  {typeLabel}
                                </span>
                                <span className="text-[9px] font-mono text-slate-400">
                                  {approxW} × {approxH} مم ({sash.glassType})
                                </span>
                              </div>
                            </div>

                            {/* Reorder and Delete Actions */}
                            <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                              {/* Open/Close toggle */}
                              <button
                                onClick={() => {
                                  const updated = design.sashes.map(s => s.id === sash.id ? { ...s, isOpen: !s.isOpen } : s);
                                  onUpdateDesign({ ...design, sashes: updated });
                                }}
                                title={sash.isOpen ? 'إغلاق الضلفة' : 'فتح الضلفة ثلاثي الأبعاد'}
                                className={`p-1 rounded transition ${sash.isOpen ? 'text-amber-400 bg-amber-400/10' : 'text-slate-400 hover:text-white'}`}
                              >
                                {sash.isOpen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              </button>
                              {/* Move Up */}
                              <button
                                onClick={() => handleMoveSash(sash.id, 'up')}
                                disabled={idx === 0}
                                title="تقديم للأعلى في الترتيب"
                                className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-20 hover:bg-slate-800 transition"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              {/* Move Down */}
                              <button
                                onClick={() => handleMoveSash(sash.id, 'down')}
                                disabled={idx === design.sashes.length - 1}
                                title="تأخير للأسفل في الترتيب"
                                className="p-1 rounded text-slate-400 hover:text-white disabled:opacity-20 hover:bg-slate-800 transition"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              {/* Duplicate */}
                              <button
                                onClick={() => handleDuplicateSash(sash.id)}
                                title="تكرار الضلفة"
                                className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-800 transition"
                              >
                                <Copy className="w-3 h-3" />
                              </button>
                              {/* Delete */}
                              <button
                                onClick={() => handleDeleteSash(sash.id)}
                                title="حذف الضلفة"
                                className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 4. Hardware and Accessories Group */}
                <div>
                  <div 
                    onClick={() => toggleNode('hardware')}
                    className="flex items-center justify-between py-1 px-1 rounded hover:bg-slate-900 cursor-pointer text-slate-400 hover:text-slate-200 font-semibold"
                  >
                    <div className="flex items-center gap-1">
                      {expandedNodes.hardware ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      <span className="text-purple-400 font-bold">الاكسسوارات والمفصلات ({design.hardware.length})</span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500">معدني</span>
                  </div>

                  {expandedNodes.hardware && (
                    <div className="mr-2 space-y-1 mt-0.5">
                      {design.hardware.map((hw, idx) => (
                        <div
                          key={hw.id}
                          className="flex items-center justify-between py-1 px-2 rounded bg-slate-900/60 border border-slate-800 text-[10px] text-slate-300"
                        >
                          <span className="truncate">{hw.nameAr}</span>
                          <span className="font-mono text-amber-400 font-bold">{hw.quantity} {hw.unit}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick Keyboard Shortcuts Hint */}
          <div className="bg-slate-950/40 p-2 rounded border border-slate-800/60 text-[10px] text-slate-400 space-y-1">
            <div className="font-bold text-slate-300 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-400" />
              <span>اختصارات لوحة مفاتيح Unity:</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono text-[9px]">
              <div><strong className="text-white">W</strong>: أداة التحريك</div>
              <div><strong className="text-white">E</strong>: أداة التدوير</div>
              <div><strong className="text-white">R</strong>: أداة التحجيم</div>
              <div><strong className="text-white">Del</strong>: حذف العنصر المختار</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Unity Inspector View */}
      {activeTab === 'inspector' && (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
          {!selectedPart ? (
            <div className="flex flex-col items-center justify-center h-48 text-center p-4 bg-slate-950/60 rounded-lg border border-slate-800 border-dashed text-slate-400">
              <Sliders className="w-8 h-8 text-slate-600 mb-2" />
              <span className="font-bold text-slate-300 text-xs">لم يتم اختيار أي جزء</span>
              <span className="text-[11px] text-slate-500 mt-1">
                انقر على أي جزء من النافذة/الباب في المشهد ثلاثي الأبعاد أو من شجرة العناصر لتعديل إحداثياته وخصائصه الهندسية.
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Selected GameObject Header Card */}
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
                    <Box className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-white text-xs truncate">{selectedPart.nameAr}</div>
                    <div className="text-[9px] text-slate-400 font-mono">ID: {selectedPart.id}</div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      if (selectedPart.type === 'mullion') handleDeleteMullion(selectedPart.id);
                      if (selectedPart.type === 'sash') handleDeleteSash(selectedPart.id);
                    }}
                    title="حذف هذا الجزء [Delete]"
                    className="p-1 rounded bg-red-950/50 hover:bg-red-900 border border-red-800/80 text-red-300 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      if (selectedPart.type === 'mullion') handleDuplicateMullion(selectedPart.id);
                      if (selectedPart.type === 'sash') handleDuplicateSash(selectedPart.id);
                    }}
                    title="تكرار هذا الجزء"
                    className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Transform Component (Unity Style X, Y, Z) */}
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-2">
                <div className="font-bold text-slate-300 flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1">
                    <Move className="w-3 h-3 text-amber-400" />
                    <span>موقع وتحويل Transform</span>
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">{transformSpace}</span>
                </div>

                {/* Mullion Transform Editor */}
                {currentMullion && (
                  <div className="space-y-2.5">
                    {/* Position Control with Position Lock */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <label className="text-slate-300 text-[11px] font-bold shrink-0">موقع القطعة:</label>
                        {currentMullion.isPositionLocked && (
                          <span className="text-[9px] px-1 py-0.2 bg-amber-500/20 text-amber-400 rounded font-bold">
                            موقع مقفول
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          disabled={currentMullion.isPositionLocked}
                          value={Math.round(currentMullion.positionMm)}
                          onChange={(e) => {
                            if (currentMullion.isPositionLocked) return;
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val)) {
                              const updated = design.mullions.map(m => m.id === currentMullion.id ? { ...m, positionMm: val } : m);
                              onUpdateDesign({ ...design, mullions: updated });
                            }
                          }}
                          className={`w-20 bg-slate-900 border rounded px-2 py-1 text-center font-mono text-xs font-bold focus:outline-none ${
                            currentMullion.isPositionLocked 
                              ? 'border-amber-500/60 text-amber-400/80 cursor-not-allowed bg-amber-950/20' 
                              : 'border-slate-700 text-amber-300 focus:border-amber-400'
                          }`}
                          step={gridSnapMm || 10}
                        />
                        <span className="text-slate-500 font-mono text-[10px]">مم</span>

                        {/* Single-click Lock / Unlock Position Button */}
                        <button
                          type="button"
                          onClick={() => {
                            const nextLocked = !currentMullion.isPositionLocked;
                            const updated = design.mullions.map(m => m.id === currentMullion.id ? { ...m, isPositionLocked: nextLocked } : m);
                            onUpdateDesign({ ...design, mullions: updated });
                          }}
                          title={currentMullion.isPositionLocked ? 'فك قفل موقع القطعة' : 'قفل موقع القطعة لمنع تحريكها'}
                          className={`p-1.5 rounded transition ${
                            currentMullion.isPositionLocked 
                              ? 'bg-amber-500 text-slate-950 shadow font-bold' 
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          {currentMullion.isPositionLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    {/* Dimension / Thickness Control with Dimension Lock */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <label className="text-slate-300 text-[11px] font-bold shrink-0">سماكة وأبعاد القطعة:</label>
                        {currentMullion.isDimensionLocked && (
                          <span className="text-[9px] px-1 py-0.2 bg-cyan-500/20 text-cyan-400 rounded font-bold">
                            أبعاد مقفولة
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          disabled={currentMullion.isDimensionLocked}
                          value={currentMullion.thicknessMm}
                          onChange={(e) => {
                            if (currentMullion.isDimensionLocked) return;
                            const val = parseFloat(e.target.value);
                            if (!isNaN(val) && val > 0) {
                              const updated = design.mullions.map(m => m.id === currentMullion.id ? { ...m, thicknessMm: val } : m);
                              onUpdateDesign({ ...design, mullions: updated });
                            }
                          }}
                          className={`w-20 bg-slate-900 border rounded px-2 py-1 text-center font-mono text-xs font-bold focus:outline-none ${
                            currentMullion.isDimensionLocked 
                              ? 'border-cyan-500/60 text-cyan-400/80 cursor-not-allowed bg-cyan-950/20' 
                              : 'border-slate-700 text-white focus:border-cyan-400'
                          }`}
                          step="5"
                        />
                        <span className="text-slate-500 font-mono text-[10px]">مم</span>

                        {/* Single-click Lock / Unlock Dimension Button */}
                        <button
                          type="button"
                          onClick={() => {
                            const nextLocked = !currentMullion.isDimensionLocked;
                            const updated = design.mullions.map(m => m.id === currentMullion.id ? { ...m, isDimensionLocked: nextLocked } : m);
                            onUpdateDesign({ ...design, mullions: updated });
                          }}
                          title={currentMullion.isDimensionLocked ? 'فك قفل أبعاد وسماكة القطعة' : 'قفل الأبعاد والسماكة لمنع التعديل'}
                          className={`p-1.5 rounded transition ${
                            currentMullion.isDimensionLocked 
                              ? 'bg-cyan-500 text-slate-950 shadow font-bold' 
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          {currentMullion.isDimensionLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    {/* Quick Alignment Presets */}
                    <div className="pt-1">
                      <span className="text-[10px] text-slate-500 block mb-1">محاذاة سريعة للمنتصف:</span>
                      <button
                        disabled={currentMullion.isPositionLocked}
                        onClick={() => {
                          if (currentMullion.isPositionLocked) return;
                          const half = currentMullion.orientation === 'horizontal' ? Math.round(H / 2) : Math.round(W / 2);
                          const updated = design.mullions.map(m => m.id === currentMullion.id ? { ...m, positionMm: half } : m);
                          onUpdateDesign({ ...design, mullions: updated });
                        }}
                        className="w-full py-1 rounded bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-amber-400 border border-slate-800 font-semibold text-[10px] transition"
                      >
                        وضع في المنتصف تماماً (50%)
                      </button>
                    </div>
                  </div>
                )}

                {/* Sash Transform & Properties Editor */}
                {currentSash && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-slate-400 text-[11px]">نوع الفتح:</label>
                      <select
                        value={currentSash.type}
                        onChange={(e) => {
                          const updated = design.sashes.map(s => s.id === currentSash.id ? { ...s, type: e.target.value as OpeningType } : s);
                          onUpdateDesign({ ...design, sashes: updated });
                        }}
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                      >
                        <option value="fixed">ثابت (Fixed)</option>
                        <option value="hinged_right">مفصلي يمين</option>
                        <option value="hinged_left">مفصلي يسار</option>
                        <option value="sliding_2panel">سحاب ضلفتين</option>
                        <option value="sliding_4panel">سحاب 4 ضلف</option>
                        <option value="tilt_and_turn">قلاب ومفصلي</option>
                        <option value="awning_top">قلاب علوي</option>
                        <option value="double_door_french">باب دبل فرنسي</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <label className="text-slate-400 text-[11px]">نوع الزجاج / الحشوة:</label>
                      <select
                        value={currentSash.glassType}
                        onChange={(e) => {
                          const updated = design.sashes.map(s => s.id === currentSash.id ? { ...s, glassType: e.target.value as GlassType } : s);
                          onUpdateDesign({ ...design, sashes: updated });
                        }}
                        className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-200 focus:outline-none focus:border-amber-400"
                      >
                        <option value="clear_double">زجاج دبل شفاف (عازل)</option>
                        <option value="clear_single">زجاج سنجل شفاف</option>
                        <option value="tinted_reflective_blue">عاكس أزرق رويال</option>
                        <option value="tinted_reflective_grey">عاكس رمادي مودرن</option>
                        <option value="frosted_privacy">زجاج رملي معتم (Privacy)</option>
                        <option value="wood_panel_solid">حشوة خشبية صلبة (Solid)</option>
                        <option value="wood_slats">شرائح خشبية ديكورية</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <label className="text-slate-400 text-[11px]">حالة الفتح ثلاثي الأبعاد:</label>
                      <button
                        onClick={() => {
                          const updated = design.sashes.map(s => s.id === currentSash.id ? { ...s, isOpen: !s.isOpen } : s);
                          onUpdateDesign({ ...design, sashes: updated });
                        }}
                        className={`px-2.5 py-1 rounded font-bold text-[10px] transition ${currentSash.isOpen ? 'bg-amber-500 text-slate-950 shadow' : 'bg-slate-800 text-slate-300'}`}
                      >
                        {currentSash.isOpen ? 'مفتوح (Open)' : 'مغلق (Closed)'}
                      </button>
                    </div>

                    {/* Sash Dimension & Position Locks */}
                    <div className="pt-2 border-t border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-300 font-bold text-[11px]">أبعاد الضلفة:</span>
                          <span className="font-mono text-amber-300 font-bold text-[10px]">
                            {Math.round((W - 2 * fw) * currentSash.widthRatio)} × {Math.round((H - 2 * fw) * currentSash.heightRatio)} مم
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !currentSash.isDimensionLocked;
                            const updated = design.sashes.map(s => s.id === currentSash.id ? { ...s, isDimensionLocked: next } : s);
                            onUpdateDesign({ ...design, sashes: updated });
                          }}
                          title={currentSash.isDimensionLocked ? 'فك قفل أبعاد الضلفة' : 'قفل أبعاد الضلفة'}
                          className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] transition ${
                            currentSash.isDimensionLocked
                              ? 'bg-cyan-500 text-slate-950 font-bold shadow'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-400'
                          }`}
                        >
                          {currentSash.isDimensionLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          <span>{currentSash.isDimensionLocked ? 'الأبعاد مقفولة' : 'قفل الأبعاد'}</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-300 font-bold text-[11px]">موقع الضلفة:</span>
                          <span className="font-mono text-slate-400 text-[10px]">
                            X: {Math.round(currentSash.xRatio * 100)}% | Y: {Math.round(currentSash.yRatio * 100)}%
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !currentSash.isPositionLocked;
                            const updated = design.sashes.map(s => s.id === currentSash.id ? { ...s, isPositionLocked: next } : s);
                            onUpdateDesign({ ...design, sashes: updated });
                          }}
                          title={currentSash.isPositionLocked ? 'فك قفل موقع الضلفة' : 'قفل موقع الضلفة'}
                          className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] transition ${
                            currentSash.isPositionLocked
                              ? 'bg-amber-500 text-slate-950 font-bold shadow'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-400'
                          }`}
                        >
                          {currentSash.isPositionLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          <span>{currentSash.isPositionLocked ? 'الموقع مقفول' : 'قفل الموقع'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Frame Member Properties */}
                {selectedPart.type === 'frame' && (
                  <div className="space-y-1.5 text-[11px] text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">قطاع البروفايل:</span>
                      <span className="font-mono text-amber-400">{spec.series}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">زاوية القص:</span>
                      <span className="font-mono text-emerald-400">45° درجة (كبس زوايا)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">عرض الحلق:</span>
                      <span className="font-mono">{spec.frameWidth} مم</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">عمق الحلق:</span>
                      <span className="font-mono">{spec.frameDepth} مم</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Material Component (PBR Albedo, Metalness, Roughness) */}
              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-2">
                <div className="font-bold text-slate-300 flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-cyan-400" />
                    <span>المادة PBR Material</span>
                  </span>
                  <span className="text-[9px] font-mono text-slate-500">Standard Shader</span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">نوع التشطيب:</span>
                    <span className="text-amber-300 font-bold">{design.profileFinish}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">معامل الانعكاس Metallic:</span>
                    <span className="font-mono text-slate-300">0.85 (ألومنيوم معماري)</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">الخشونة Roughness:</span>
                    <span className="font-mono text-slate-300">0.18 (مطفأ ناعم)</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: High-Precision Generation Engine */}
      {activeTab === 'engine' && (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
          {/* Precision Tolerance Switch */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-2">
            <div className="font-bold text-slate-200 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                <span>دقة محرك التوليد الهندسي:</span>
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono">
                {engineConfig.precisionMode === 'micron_0_01mm' ? '0.01 مم' : engineConfig.precisionMode === 'cnc_0_1mm' ? '0.1 مم' : '1.0 مم'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 text-[10px]">
              <button
                onClick={() => onChangeEngineConfig({ ...engineConfig, precisionMode: 'workshop_1mm', toleranceMm: 1.0 })}
                className={`p-1.5 rounded text-center transition border ${engineConfig.precisionMode === 'workshop_1mm' ? 'bg-amber-500 text-slate-950 font-bold border-amber-400' : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'}`}
              >
                <div>ورشة عادية</div>
                <div className="font-mono text-[9px]">1.0 مم</div>
              </button>

              <button
                onClick={() => onChangeEngineConfig({ ...engineConfig, precisionMode: 'cnc_0_1mm', toleranceMm: 0.1 })}
                className={`p-1.5 rounded text-center transition border ${engineConfig.precisionMode === 'cnc_0_1mm' ? 'bg-amber-500 text-slate-950 font-bold border-amber-400' : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'}`}
              >
                <div>صناعي CNC</div>
                <div className="font-mono text-[9px]">0.1 مم</div>
              </button>

              <button
                onClick={() => onChangeEngineConfig({ ...engineConfig, precisionMode: 'micron_0_01mm', toleranceMm: 0.01 })}
                className={`p-1.5 rounded text-center transition border ${engineConfig.precisionMode === 'micron_0_01mm' ? 'bg-amber-500 text-slate-950 font-bold border-amber-400' : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'}`}
              >
                <div>ميكرون فائق</div>
                <div className="font-mono text-[9px]">0.01 مم</div>
              </button>
            </div>
          </div>

          {/* Advanced Architectural Engineering Features */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-2">
            <span className="font-bold text-slate-300 text-[11px] block">خصائص الهيكل المعماري:</span>

            {/* Thermal Break toggle */}
            <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
              <div className="flex flex-col">
                <span className="text-slate-200 font-semibold">عزل حراري (Thermal Break):</span>
                <span className="text-[9px] text-slate-400">بولي أميد PA66 عازل للحرارة والصوت</span>
              </div>
              <input
                type="checkbox"
                checked={engineConfig.thermalBreak}
                onChange={(e) => onChangeEngineConfig({ ...engineConfig, thermalBreak: e.target.checked })}
                className="w-4 h-4 rounded text-amber-500 accent-amber-500 cursor-pointer"
              />
            </div>

            {/* Joint Type */}
            <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
              <div className="flex flex-col">
                <span className="text-slate-200 font-semibold">زوايا التجميع:</span>
                <span className="text-[9px] text-slate-400">45° كبس زوايا مع كورنر هيدروليكي</span>
              </div>
              <select
                value={engineConfig.jointType}
                onChange={(e) => onChangeEngineConfig({ ...engineConfig, jointType: e.target.value as 'miter_45' | 'butt_90' })}
                className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-200"
              >
                <option value="miter_45">45° Miter كبس</option>
                <option value="butt_90">90° ميكانيكي</option>
              </select>
            </div>

            {/* Glazing Unit Structure */}
            <div className="flex items-center justify-between py-1 border-b border-slate-800/80">
              <div className="flex flex-col">
                <span className="text-slate-200 font-semibold">تكوين الزجاج:</span>
                <span className="text-[9px] text-slate-400">دبل جلاس عازل بفاصل ألومنيوم</span>
              </div>
              <select
                value={engineConfig.glazingType}
                onChange={(e) => onChangeEngineConfig({ ...engineConfig, glazingType: e.target.value as any })}
                className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-200"
              >
                <option value="double_24mm">دبل 24 مم (6-12-6)</option>
                <option value="single_6mm">سنجل 6 مم</option>
                <option value="triple_32mm">تربل 32 مم عازل</option>
              </select>
            </div>

            {/* EPDM Gaskets */}
            <div className="flex items-center justify-between py-1">
              <div className="flex flex-col">
                <span className="text-slate-200 font-semibold">مطاط EPDM مانع التسريب:</span>
                <span className="text-[9px] text-slate-400">جوانات مطاطية ألمانية محيطية</span>
              </div>
              <input
                type="checkbox"
                checked={engineConfig.epdmGaskets}
                onChange={(e) => onChangeEngineConfig({ ...engineConfig, epdmGaskets: e.target.checked })}
                className="w-4 h-4 rounded text-amber-500 accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          {/* High-Precision Generators & Exports */}
          <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-2">
            <span className="font-bold text-slate-300 text-[11px] block">توليد المخرجات الهندسية فائقة الدقة:</span>

            <div className="space-y-1.5">
              {/* Ultra-HD 4K Screenshot */}
              <button
                onClick={() => onCaptureUltraHD('4k')}
                className="w-full py-2 px-3 rounded-md bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold flex items-center justify-center gap-2 shadow transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>توليد ريندر فوتوغرافي فائق الدقة (4K Ultra-HD)</span>
              </button>

              {/* Vector DXF CAD Download */}
              <button
                onClick={handleExportDXF}
                className="w-full py-2 px-3 rounded-md bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold flex items-center justify-center gap-2 border border-slate-700 transition"
              >
                <FileCode className="w-4 h-4" />
                <span>تصدير مخطط أوتوكاد فائق الدقة (CAD DXF Vector)</span>
              </button>

              {/* Unity Prefab Asset Package Export */}
              <button
                onClick={handleExportToUnity}
                disabled={isExportingUnity}
                className="w-full py-2 px-3 rounded-md bg-slate-900 hover:bg-slate-800 text-emerald-300 font-bold flex items-center justify-center gap-2 border border-emerald-500/40 transition"
              >
                <Box className="w-4 h-4 text-emerald-400" />
                <span>
                  {isExportingUnity ? 'جارٍ تصدير بريفاب Unity...' : 'تصدير بريفاب لمشروع Unity (.glb + Meta)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Camera Navigation Footer */}
      {onResetCameraView && (
        <div className="bg-slate-950 p-2 border-t border-slate-800 flex items-center justify-between text-[10px]">
          <span className="text-slate-400">توجيه الكاميرا:</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => onResetCameraView('front')}
              className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
            >
              أمام Front
            </button>
            <button
              onClick={() => onResetCameraView('top')}
              className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
            >
              أعلى Top
            </button>
            <button
              onClick={() => onResetCameraView('side')}
              className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition"
            >
              جانب Side
            </button>
            <button
              onClick={() => onResetCameraView('perspective')}
              className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold transition"
            >
              منظور 3D
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
