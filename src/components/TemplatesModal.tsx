import React, { useState } from 'react';
import { DoorWindowDesign } from '../types/cad';
import { PRESET_TEMPLATES } from '../data/templates';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { X, Layers, Check, DoorOpen, LayoutGrid, Sparkles } from 'lucide-react';

interface TemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: DoorWindowDesign) => void;
  onOpenCustomWizard?: () => void;
}

export const TemplatesModal: React.FC<TemplatesModalProps> = ({
  isOpen,
  onClose,
  onSelectTemplate,
  onOpenCustomWizard,
}) => {
  const [filterCategory, setFilterCategory] = useState<'all' | 'door' | 'window' | 'curtain_wall'>('all');

  if (!isOpen) return null;

  const filteredTemplates = filterCategory === 'all'
    ? PRESET_TEMPLATES
    : PRESET_TEMPLATES.filter(t => t.category === filterCategory);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                مكتبة النماذج الجاهزة للأبواب والشبابيك (Preset CAD Library)
              </h3>
              <p className="text-xs text-slate-400">
                نماذج جاهزة هندسياً بكافة تفاصيل المقاطع والإكسسوارات أو إنشاء نموذج مخصص
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenCustomWizard && (
              <button
                onClick={() => {
                  onClose();
                  onOpenCustomWizard();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold rounded-lg text-xs transition shadow-md"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>إنشاء نموذج مخصص من الصفر</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter Categories Bar */}
        <div className="flex items-center gap-2 px-6 py-3 bg-slate-900/60 border-b border-slate-800 text-xs">
          <button
            onClick={() => setFilterCategory('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${filterCategory === 'all' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`}
          >
            جميع النماذج ({PRESET_TEMPLATES.length})
          </button>
          <button
            onClick={() => setFilterCategory('door')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${filterCategory === 'door' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`}
          >
            الأبواب (Doors)
          </button>
          <button
            onClick={() => setFilterCategory('window')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${filterCategory === 'window' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`}
          >
            الشبابيك (Windows)
          </button>
          <button
            onClick={() => setFilterCategory('curtain_wall')}
            className={`px-3 py-1.5 rounded-lg font-bold transition ${filterCategory === 'curtain_wall' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`}
          >
            واجهات كرتن وول (Facades)
          </button>
        </div>

        {/* Gallery Grid */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTemplates.map((template) => {
            const spec = PROFILE_SYSTEMS.find(p => p.id === template.profileSpecId) || PROFILE_SYSTEMS[0];
            return (
              <div
                key={template.id}
                className="group bg-slate-950 border border-slate-800 hover:border-amber-500/60 rounded-xl p-4 transition flex flex-col justify-between shadow-lg hover:shadow-amber-500/10"
              >
                <div>
                  {/* Schematic Mini Thumbnail */}
                  <div className="h-44 bg-slate-900 rounded-lg mb-3 flex items-center justify-center p-2 relative overflow-hidden border border-slate-800/80 group-hover:border-slate-700">
                    <svg
                      viewBox={`0 0 ${template.overallWidthMm} ${template.overallHeightMm}`}
                      className="max-h-full max-w-full drop-shadow"
                    >
                      {/* Frame */}
                      <rect
                        x="0"
                        y="0"
                        width={template.overallWidthMm}
                        height={template.overallHeightMm}
                        fill="#1e293b"
                        stroke="#64748b"
                        strokeWidth="30"
                      />
                      {/* Sashes & panels */}
                      {template.sashes.map((s, idx) => {
                        const bayX = 50 + (template.overallWidthMm - 100) * s.xRatio;
                        const bayY = 50 + (template.overallHeightMm - 100) * s.yRatio;
                        const bayW = (template.overallWidthMm - 100) * s.widthRatio;
                        const bayH = (template.overallHeightMm - 100) * s.heightRatio;
                        const isWood = s.glassType.includes('wood');
                        return (
                          <rect
                            key={idx}
                            x={bayX}
                            y={bayY}
                            width={bayW}
                            height={bayH}
                            fill={isWood ? '#92400e' : '#0284c7'}
                            stroke="#0f172a"
                            strokeWidth="20"
                            opacity="0.85"
                          />
                        );
                      })}
                    </svg>

                    <span className="absolute top-2 right-2 bg-slate-950/80 px-2 py-0.5 rounded text-[10px] font-mono text-amber-400 border border-slate-800">
                      {template.overallWidthMm} × {template.overallHeightMm} مم
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-white group-hover:text-amber-400 transition">
                    {template.nameAr}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    {template.notes}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                      {spec.series}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {template.sashes.length} ضلف/حشوات
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {template.hardware.length} إكسسوارات
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    onSelectTemplate(template);
                    onClose();
                  }}
                  className="mt-4 w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition"
                >
                  <Check className="w-4 h-4" />
                  <span>تحميل وتعديل هذا النموذج</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
