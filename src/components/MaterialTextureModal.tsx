import React, { useState } from 'react';
import { DoorWindowDesign } from '../types/cad';
import { 
  Sparkles, 
  Upload, 
  X, 
  Check, 
  RotateCcw, 
  Sliders, 
  Eye, 
  Palette,
  Image as ImageIcon
} from 'lucide-react';

interface MaterialTextureModalProps {
  isOpen: boolean;
  onClose: () => void;
  design: DoorWindowDesign;
  onUpdateDesign: (updated: DoorWindowDesign) => void;
}

export const MaterialTextureModal: React.FC<MaterialTextureModalProps> = ({
  isOpen,
  onClose,
  design,
  onUpdateDesign,
}) => {
  const [textureUrl, setTextureUrl] = useState<string>(design.customTextureUrl || '');
  const [roughness, setRoughness] = useState<number>(design.customTextureRoughness ?? 0.35);
  const [metalness, setMetalness] = useState<number>(design.customTextureMetalness ?? 0.85);
  const [textureScale, setTextureScale] = useState<number>(design.customTextureScale ?? 1.0);
  const [tintColor, setTintColor] = useState<string>(design.customTextureColor || '#22262d');

  if (!isOpen) return null;

  // Handle local image file upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setTextureUrl(result);
    };
    reader.readAsDataURL(file);
  };

  // Presets like Blender / Adeko material libraries
  const PRESET_TEXTURES = [
    {
      name: 'أسود مطفي معماري ملوكي (Matte Anthracite)',
      color: '#18181b',
      roughness: 0.55,
      metalness: 0.6,
      scale: 1.0,
      url: '',
    },
    {
      name: 'شامبين مذهب لامع (Champagne Bronze)',
      color: '#c5a059',
      roughness: 0.18,
      metalness: 0.92,
      scale: 1.0,
      url: '',
    },
    {
      name: 'فضي مأنودز نقي (Pure Anodized Silver)',
      color: '#cbd5e1',
      roughness: 0.25,
      metalness: 0.88,
      scale: 1.0,
      url: '',
    },
    {
      name: 'أبيض بودرة ناصع (Powder Pure White)',
      color: '#f8fafc',
      roughness: 0.3,
      metalness: 0.1,
      scale: 1.0,
      url: '',
    },
    {
      name: 'خشب سنديان معتق (Oak Woodgrain Texture)',
      color: '#9a5824',
      roughness: 0.65,
      metalness: 0.05,
      scale: 2.0,
      // Sample procedural wood SVG as data url
      url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="%238a4a1c"/><path d="M0,20 Q50,35 100,20 T200,25 M0,60 Q50,45 100,60 T200,55 M0,110 Q50,125 100,110 T200,115 M0,160 Q50,145 100,160 T200,165" stroke="%23582506" stroke-width="4" fill="none" opacity="0.6"/><circle cx="140" cy="90" r="14" fill="%233e1a04" opacity="0.5"/></svg>',
    },
    {
      name: 'خشب جوز داكن فاخر (Dark Walnut Texture)',
      color: '#3e1c0c',
      roughness: 0.5,
      metalness: 0.05,
      scale: 2.0,
      url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="%2338180a"/><path d="M0,30 Q60,15 120,30 T200,20 M0,80 Q70,95 140,80 T200,85 M0,140 Q60,125 120,140 T200,135" stroke="%231a0a03" stroke-width="5" fill="none" opacity="0.7"/></svg>',
    },
  ];

  const handleApplyPreset = (p: typeof PRESET_TEXTURES[0]) => {
    setTintColor(p.color);
    setRoughness(p.roughness);
    setMetalness(p.metalness);
    setTextureScale(p.scale);
    setTextureUrl(p.url);
  };

  const handleSaveAndApply = () => {
    onUpdateDesign({
      ...design,
      customTextureUrl: textureUrl,
      customTextureRoughness: roughness,
      customTextureMetalness: metalness,
      customTextureScale: textureScale,
      customTextureColor: tintColor,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  const handleReset = () => {
    setTextureUrl('');
    setRoughness(0.35);
    setMetalness(0.85);
    setTextureScale(1.0);
    setTintColor('#22262d');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-400 border border-amber-500/20">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                محرر الخامات والصبغات (Blender & Adeko Shader Studio)
              </h3>
              <p className="text-xs text-slate-400">
                استيراد وتخصيص خامات الألومنيوم والخشب، درجات اللمعان والمعدنية، وخرائط النقشة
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
          {/* Preset Buttons */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>مكتبة صبغات وخامات احترافية جاهزة (Presets):</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PRESET_TEXTURES.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleApplyPreset(p)}
                  className="p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-right transition flex items-center gap-2.5"
                >
                  <div
                    className="w-5 h-5 rounded-lg border border-slate-700 shadow shrink-0"
                    style={{ backgroundColor: p.color }}
                  />
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-white block truncate">{p.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      خشونة: {p.roughness} • معدنية: {p.metalness}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Texture Image Upload */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>استيراد صورة نقشة أو خامة مخصصة (Custom Texture Map):</span>
            </span>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <label className="flex-1 w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 border-2 border-dashed border-slate-700 hover:border-cyan-400/80 rounded-xl cursor-pointer text-xs transition">
                <Upload className="w-4 h-4 text-cyan-400" />
                <span className="text-slate-300 font-bold">رفع صورة نقشة (PNG / JPG / WebP)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              {textureUrl && (
                <div className="flex items-center gap-3 bg-slate-900 p-2 rounded-xl border border-slate-800">
                  <img
                    src={textureUrl}
                    alt="Custom Texture Preview"
                    className="w-12 h-12 rounded-lg object-cover border border-slate-700"
                  />
                  <div className="text-xs">
                    <span className="text-emerald-400 font-bold block">تم تحميل الخامة</span>
                    <button
                      onClick={() => setTextureUrl('')}
                      className="text-red-400 hover:underline text-[10px]"
                    >
                      إزالة واستعادة الافتراضي
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Material Shader Sliders */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              <span>خصائص فيزياء السطح والانعكاس (PBR Physical Properties):</span>
            </span>

            {/* Tint Color */}
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300 font-medium">لون الصبغة الأساسي (Albedo Tint):</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={tintColor}
                  onChange={(e) => setTintColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                />
                <span className="font-mono text-white text-xs">{tintColor}</span>
              </div>
            </div>

            {/* Roughness Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">الخشونة / نعومة السطح (Roughness):</span>
                <span className="text-amber-400 font-mono font-bold">{roughness.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={roughness}
                onChange={(e) => setRoughness(parseFloat(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>0.0 (لامع ومرآتي فائق)</span>
                <span>1.0 (مطفي وخشن بالكامل)</span>
              </div>
            </div>

            {/* Metalness Slider */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">المعدنية / الانعكاس الفلزي (Metalness):</span>
                <span className="text-cyan-400 font-mono font-bold">{metalness.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={metalness}
                onChange={(e) => setMetalness(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>0.0 (عازل ديإلكتريك / خشب)</span>
                <span>1.0 (معدن ألومنيوم خالص)</span>
              </div>
            </div>

            {/* Texture Scale / UV Tiling */}
            {textureUrl && (
              <div className="space-y-1 pt-2 border-t border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">مقياس تكرار نقشة الخامة (UV Tiling Scale):</span>
                  <span className="text-purple-300 font-mono font-bold">{textureScale.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="5.0"
                  step="0.1"
                  value={textureScale}
                  onChange={(e) => setTextureScale(parseFloat(e.target.value))}
                  className="w-full accent-purple-400 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Live Sphere Swatch Preview */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-full shadow-2xl border-2 border-slate-700 relative overflow-hidden flex items-center justify-center transition"
                style={{
                  backgroundColor: tintColor,
                  backgroundImage: textureUrl ? `url(${textureUrl})` : undefined,
                  backgroundSize: `${textureScale * 50}%`,
                  boxShadow: `0 0 25px ${tintColor}44, inset 0 0 15px rgba(255,255,255,${(1 - roughness) * 0.7})`,
                }}
              >
                <div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `linear-gradient(135deg, rgba(255,255,255,${(1 - roughness) * 0.8}) 0%, transparent 50%, rgba(0,0,0,0.7) 100%)`,
                  }}
                />
              </div>
              <div className="text-xs">
                <span className="font-bold text-white block">معاينة الانعكاس واللمعان</span>
                <span className="text-slate-400 text-[11px]">
                  {metalness > 0.5 ? 'سطح معدني ألومنيوم' : 'سطح خشبي / غير معدني'} • {roughness < 0.3 ? 'شديد اللمعان' : 'مطفي'}
                </span>
              </div>
            </div>

            <button
              onClick={handleReset}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 text-xs transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleSaveAndApply}
              className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs transition shadow-lg shadow-amber-500/20 flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>تطبيق الصبغة والخامة على النموذج</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
