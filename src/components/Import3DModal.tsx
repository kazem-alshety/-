import React, { useState, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { 
  Upload, 
  X, 
  Check, 
  Trash2, 
  Sliders, 
  Eye, 
  RotateCw, 
  Maximize, 
  Move, 
  Box, 
  Layers, 
  Sparkles,
  Info
} from 'lucide-react';

export interface Imported3DModelData {
  id: string;
  name: string;
  format: 'glb' | 'gltf' | 'obj';
  object3D: THREE.Object3D;
  stats: {
    vertices: number;
    triangles: number;
    partsCount: number;
    dimensionsCm: { x: number; y: number; z: number };
  };
  transform: {
    scale: number;
    positionCm: { x: number; y: number; z: number };
    rotationDeg: { x: number; y: number; z: number };
    wireframe: boolean;
    opacity: number;
    colorTint?: string;
  };
}

interface Import3DModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentImportedModels: Imported3DModelData[];
  onAddImportedModel: (model: Imported3DModelData) => void;
  onUpdateImportedModel: (model: Imported3DModelData) => void;
  onDeleteImportedModel: (id: string) => void;
  frameWidthCm: number;
  frameHeightCm: number;
}

export const Import3DModal: React.FC<Import3DModalProps> = ({
  isOpen,
  onClose,
  currentImportedModels,
  onAddImportedModel,
  onUpdateImportedModel,
  onDeleteImportedModel,
  frameWidthCm,
  frameHeightCm,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string | null>(
    currentImportedModels[0]?.id || null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const activeModel = currentImportedModels.find(m => m.id === selectedModelId) || currentImportedModels[0];

  // Handle file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setIsProcessing(true);

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'glb' && ext !== 'gltf' && ext !== 'obj') {
      setErrorMsg('الصيغة غير مدعومة. يرجى اختيار ملف ثلاثي أبعاد بصيغة GLB أو GLTF أو OBJ (أشهر صيغ تبادل بلندر ويونتي).');
      setIsProcessing(false);
      return;
    }

    try {
      const arrayBuffer = await file.arrayBuffer();
      let loadedObject: THREE.Object3D;

      if (ext === 'glb' || ext === 'gltf') {
        const gltfLoader = new GLTFLoader();
        const gltf = await new Promise<any>((resolve, reject) => {
          gltfLoader.parse(arrayBuffer, '', resolve, reject);
        });
        loadedObject = gltf.scene || gltf.scenes[0];
      } else {
        const text = new TextDecoder().decode(arrayBuffer);
        const objLoader = new OBJLoader();
        loadedObject = objLoader.parse(text);
      }

      // Calculate bounding box and statistics
      let vertexCount = 0;
      let triangleCount = 0;
      let partsCount = 0;

      loadedObject.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          partsCount++;
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          if (mesh.geometry) {
            const geo = mesh.geometry;
            if (geo.attributes.position) {
              vertexCount += geo.attributes.position.count;
            }
            if (geo.index) {
              triangleCount += geo.index.count / 3;
            } else if (geo.attributes.position) {
              triangleCount += geo.attributes.position.count / 3;
            }
          }
        }
      });

      const bbox = new THREE.Box3().setFromObject(loadedObject);
      const size = new THREE.Vector3();
      bbox.getSize(size);

      // Convert size to cm (assume source is in meters or scale appropriately)
      const sizeCm = {
        x: Math.round(size.x * 100 * 10) / 10,
        y: Math.round(size.y * 100 * 10) / 10,
        z: Math.round(size.z * 100 * 10) / 10,
      };

      // Center the object at its internal origin
      const center = new THREE.Vector3();
      bbox.getCenter(center);
      loadedObject.position.sub(center);

      const rootWrapper = new THREE.Group();
      rootWrapper.add(loadedObject);

      const newModel: Imported3DModelData = {
        id: `import_${Date.now()}`,
        name: file.name,
        format: ext as 'glb' | 'gltf' | 'obj',
        object3D: rootWrapper,
        stats: {
          vertices: vertexCount,
          triangles: Math.round(triangleCount),
          partsCount,
          dimensionsCm: sizeCm,
        },
        transform: {
          scale: 1.0,
          positionCm: { x: 0, y: 0, z: 0 },
          rotationDeg: { x: 0, y: 0, z: 0 },
          wireframe: false,
          opacity: 1.0,
          colorTint: '#ffffff',
        },
      };

      onAddImportedModel(newModel);
      setSelectedModelId(newModel.id);
      setIsProcessing(false);
    } catch (err: any) {
      console.error('Failed to parse 3D file', err);
      setErrorMsg(`حدث خطأ أثناء معالجة ملف الـ 3D: ${err.message || 'الملف تالف'}`);
      setIsProcessing(false);
    }
  };

  // Update active model transform
  const updateTransform = (partial: Partial<Imported3DModelData['transform']>) => {
    if (!activeModel) return;
    const updated: Imported3DModelData = {
      ...activeModel,
      transform: {
        ...activeModel.transform,
        ...partial,
      },
    };
    onUpdateImportedModel(updated);
  };

  // Auto-fit to frame cavity
  const handleAutoFitToFrame = () => {
    if (!activeModel) return;
    const modelDim = activeModel.stats.dimensionsCm;
    if (modelDim.x > 0 && modelDim.y > 0) {
      const scaleX = (frameWidthCm * 0.9) / modelDim.x;
      const scaleY = (frameHeightCm * 0.9) / modelDim.y;
      const finalScale = Math.min(scaleX, scaleY);
      updateTransform({
        scale: Math.max(0.01, Math.round(finalScale * 100) / 100),
        positionCm: { x: 0, y: 0, z: 0 },
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-500/10 rounded-xl text-purple-400 border border-purple-500/20">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                استيراد وتنقيح نماذج 3D (Blender / Unity / GLTF / OBJ)
              </h3>
              <p className="text-xs text-slate-400">
                استيراد مجسمات من بلندر ويونتي، فحص أجزائها، وتعديل المقياس والموقع ومحاذاتها مع الشباك أو الباب
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Upload Area */}
          <div className="bg-slate-950 p-6 rounded-2xl border-2 border-dashed border-purple-500/40 hover:border-purple-400/80 transition text-center space-y-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".glb,.gltf,.obj"
              className="hidden"
            />

            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 mx-auto flex items-center justify-center">
              <Upload className="w-6 h-6 animate-bounce" />
            </div>

            <div>
              <h4 className="font-bold text-sm text-white">
                اضغط لاختيار ملف ثلاثي الأبعاد من جهازك
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                يدعم صيغ <strong className="text-purple-300">.GLB</strong> و <strong className="text-purple-300">.GLTF</strong> و <strong className="text-purple-300">.OBJ</strong> المصدرة من Blender أو Unity
              </p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-purple-600/20 inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>{isProcessing ? 'جاري قراءة النموذج...' : 'اختيار ملف 3D'}</span>
            </button>

            {errorMsg && (
              <div className="p-3 bg-red-950/60 border border-red-800 rounded-lg text-xs text-red-300 mt-2">
                {errorMsg}
              </div>
            )}
          </div>

          {/* List of Loaded Models & Tuning Controls */}
          {currentImportedModels.length > 0 && activeModel && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Models List (4 cols) */}
              <div className="md:col-span-4 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-slate-300 block">
                  النماذج المستوردة في المشهد ({currentImportedModels.length}):
                </span>

                <div className="space-y-2">
                  {currentImportedModels.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setSelectedModelId(m.id)}
                      className={`p-3 rounded-xl cursor-pointer border transition flex items-center justify-between ${
                        m.id === activeModel.id
                          ? 'bg-purple-950/40 border-purple-500/60 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-xs truncate text-purple-300">
                          {m.name}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {m.format.toUpperCase()} • {m.stats.triangles.toLocaleString()} وجه
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteImportedModel(m.id);
                        }}
                        className="p-1 hover:text-red-400 transition"
                        title="حذف هذا النموذج"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tuning & Editing Panel (8 cols) */}
              <div className="md:col-span-8 bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>لوحة التنقيح والتعديل (Model Tuning Inspector)</span>
                  </span>

                  <button
                    onClick={handleAutoFitToFrame}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 font-bold text-[11px] transition"
                    title="تعديل المقياس تلقائياً ليتناسب مع فتحة الشباك"
                  >
                    <Maximize className="w-3 h-3" />
                    <span>محاذاة تلقائية مع الفتحة</span>
                  </button>
                </div>

                {/* Model Statistics Grid */}
                <div className="grid grid-cols-4 gap-2 bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 text-center text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px]">الرؤوس</span>
                    <strong className="text-white font-mono">{activeModel.stats.vertices.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">المثلثات</span>
                    <strong className="text-white font-mono">{activeModel.stats.triangles.toLocaleString()}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">الشبكات</span>
                    <strong className="text-cyan-400 font-mono">{activeModel.stats.partsCount}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">الأبعاد</span>
                    <strong className="text-amber-400 font-mono text-[11px]">
                      {activeModel.stats.dimensionsCm.x}×{activeModel.stats.dimensionsCm.y} سم
                    </strong>
                  </div>
                </div>

                {/* Scale Slider */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">مقياس التكبير/التصغير (Scale):</span>
                    <span className="text-purple-300 font-mono font-bold">
                      {activeModel.transform.scale.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="5.0"
                    step="0.05"
                    value={activeModel.transform.scale}
                    onChange={(e) => updateTransform({ scale: parseFloat(e.target.value) })}
                    className="w-full accent-purple-500 cursor-pointer"
                  />
                </div>

                {/* Position Offset (X, Y, Z in cm) */}
                <div className="space-y-1.5">
                  <span className="text-slate-400 block text-xs">
                    الموقع والإزاحة بالسنتيمتر (Position cm):
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-900 p-1.5 rounded border border-slate-800 flex items-center justify-between">
                      <span className="text-red-400 font-bold font-mono">X:</span>
                      <input
                        type="number"
                        step="1"
                        value={activeModel.transform.positionCm.x}
                        onChange={(e) => updateTransform({
                          positionCm: { ...activeModel.transform.positionCm, x: parseFloat(e.target.value) || 0 }
                        })}
                        className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 text-[10px]">سم</span>
                    </div>

                    <div className="bg-slate-900 p-1.5 rounded border border-slate-800 flex items-center justify-between">
                      <span className="text-green-400 font-bold font-mono">Y:</span>
                      <input
                        type="number"
                        step="1"
                        value={activeModel.transform.positionCm.y}
                        onChange={(e) => updateTransform({
                          positionCm: { ...activeModel.transform.positionCm, y: parseFloat(e.target.value) || 0 }
                        })}
                        className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 text-[10px]">سم</span>
                    </div>

                    <div className="bg-slate-900 p-1.5 rounded border border-slate-800 flex items-center justify-between">
                      <span className="text-blue-400 font-bold font-mono">Z:</span>
                      <input
                        type="number"
                        step="1"
                        value={activeModel.transform.positionCm.z}
                        onChange={(e) => updateTransform({
                          positionCm: { ...activeModel.transform.positionCm, z: parseFloat(e.target.value) || 0 }
                        })}
                        className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 text-[10px]">سم</span>
                    </div>
                  </div>
                </div>

                {/* Rotation (Degrees) */}
                <div className="space-y-1.5">
                  <span className="text-slate-400 block text-xs">
                    دوران المجسم بالدرجات (Rotation Degrees):
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-900 p-1.5 rounded border border-slate-800 flex items-center justify-between">
                      <span className="text-red-400 font-bold font-mono">Rot X:</span>
                      <input
                        type="number"
                        step="15"
                        value={activeModel.transform.rotationDeg.x}
                        onChange={(e) => updateTransform({
                          rotationDeg: { ...activeModel.transform.rotationDeg, x: parseFloat(e.target.value) || 0 }
                        })}
                        className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 text-[10px]">°</span>
                    </div>

                    <div className="bg-slate-900 p-1.5 rounded border border-slate-800 flex items-center justify-between">
                      <span className="text-green-400 font-bold font-mono">Rot Y:</span>
                      <input
                        type="number"
                        step="15"
                        value={activeModel.transform.rotationDeg.y}
                        onChange={(e) => updateTransform({
                          rotationDeg: { ...activeModel.transform.rotationDeg, y: parseFloat(e.target.value) || 0 }
                        })}
                        className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 text-[10px]">°</span>
                    </div>

                    <div className="bg-slate-900 p-1.5 rounded border border-slate-800 flex items-center justify-between">
                      <span className="text-blue-400 font-bold font-mono">Rot Z:</span>
                      <input
                        type="number"
                        step="15"
                        value={activeModel.transform.rotationDeg.z}
                        onChange={(e) => updateTransform({
                          rotationDeg: { ...activeModel.transform.rotationDeg, z: parseFloat(e.target.value) || 0 }
                        })}
                        className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                      />
                      <span className="text-slate-500 text-[10px]">°</span>
                    </div>
                  </div>
                </div>

                {/* Shading & Opacity */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800 text-xs">
                  <div>
                    <label className="flex items-center gap-2 cursor-pointer select-none text-slate-300">
                      <input
                        type="checkbox"
                        checked={activeModel.transform.wireframe}
                        onChange={(e) => updateTransform({ wireframe: e.target.checked })}
                        className="rounded accent-purple-500 w-4 h-4 cursor-pointer"
                      />
                      <span>عرض شبكي (Wireframe)</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-[11px]">تعتيم/شفافية:</span>
                    <input
                      type="range"
                      min="0.1"
                      max="1.0"
                      step="0.05"
                      value={activeModel.transform.opacity}
                      onChange={(e) => updateTransform({ opacity: parseFloat(e.target.value) })}
                      className="w-24 accent-purple-500 cursor-pointer"
                    />
                    <span className="text-white font-mono text-[10px]">
                      {Math.round(activeModel.transform.opacity * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-purple-600/20"
            >
              تم واعتماد التعديلات في المشهد
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
