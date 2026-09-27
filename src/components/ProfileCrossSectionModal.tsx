import React, { useState } from 'react';
import { ProfileSpec } from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { X, Sliders, Layers, Ruler, Check } from 'lucide-react';

interface ProfileCrossSectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSpecId: string;
  onSelectSpec: (specId: string) => void;
}

export const ProfileCrossSectionModal: React.FC<ProfileCrossSectionModalProps> = ({
  isOpen,
  onClose,
  currentSpecId,
  onSelectSpec,
}) => {
  const [selectedId, setSelectedId] = useState(currentSpecId);
  const spec = PROFILE_SYSTEMS.find(p => p.id === selectedId) || PROFILE_SYSTEMS[0];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/10 rounded-lg text-cyan-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                فاحص المقاطع الهندسية التفصيلية (Profile Cross-Sections)
              </h3>
              <p className="text-xs text-slate-400">
                عرض قطاعات الألمنيوم والخشب بسماكات الجدران، مجاري الكوتشوك وحجرات العزل
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Profile Selector List */}
          <div className="space-y-2 border-l border-slate-800 pl-4">
            <span className="text-xs font-bold text-slate-400 block mb-2">اختر نظام البروفيل:</span>
            {PROFILE_SYSTEMS.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`w-full text-right p-3 rounded-xl border text-xs transition ${selectedId === p.id ? 'bg-amber-500/10 border-amber-500 text-amber-400 font-bold' : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:bg-slate-800'}`}
              >
                <div className="font-bold">{p.nameAr}</div>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">{p.series} • {p.weightPerMeterKg} كغ/م</div>
              </button>
            ))}
          </div>

          {/* Detailed CAD Cross Section Viewport */}
          <div className="md:col-span-2 space-y-4">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 flex flex-col items-center justify-center relative overflow-hidden h-72">
              {/* Technical CAD Cross-section SVG */}
              <svg viewBox="0 0 300 200" className="w-full h-full max-w-sm">
                <defs>
                  <pattern id="metalHatch" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="0" y2="6" stroke="#475569" strokeWidth="1" />
                  </pattern>
                </defs>

                {/* Outer Profile Wall */}
                <rect x="50" y="30" width="180" height="130" rx="4" fill="none" stroke="#64748b" strokeWidth="3" />
                
                {/* Internal Chambers & Hollow cavities (غرف العزل الداخلية) */}
                <rect x="62" y="42" width="45" height="50" fill="url(#metalHatch)" stroke="#38bdf8" strokeWidth="1.5" />
                <rect x="115" y="42" width="45" height="50" fill="url(#metalHatch)" stroke="#38bdf8" strokeWidth="1.5" />
                <rect x="168" y="42" width="50" height="50" fill="url(#metalHatch)" stroke="#38bdf8" strokeWidth="1.5" />
                
                {/* Polyamide Thermal Break strip if thermal break system */}
                {spec.id.includes('thermal') && (
                  <rect x="110" y="30" width="20" height="130" fill="#f59e0b" stroke="#d97706" strokeWidth="2" opacity="0.9" />
                )}

                {/* Screw Boss (مجاري براغي التجميع) */}
                <circle cx="75" cy="125" r="7" fill="none" stroke="#94a3b8" strokeWidth="2" />
                <circle cx="75" cy="125" r="2.5" fill="#94a3b8" />

                <circle cx="185" cy="125" r="7" fill="none" stroke="#94a3b8" strokeWidth="2" />
                <circle cx="185" cy="125" r="2.5" fill="#94a3b8" />

                {/* Gasket Channel (مجرى كاوتشوك السداد EPDM) */}
                <path d="M 45 60 L 50 60 L 50 80 L 45 80" stroke="#f43f5e" strokeWidth="2" fill="none" />
                <circle cx="43" cy="70" r="3" fill="#f43f5e" />

                {/* Dimension Arrows */}
                <line x1="50" y1="175" x2="230" y2="175" stroke="#fbbf24" strokeWidth="1.5" />
                <text x="140" y="190" textAnchor="middle" fill="#fbbf24" fontSize="12" fontFamily="monospace">
                  العرض: {spec.frameWidth} مم
                </text>

                <line x1="245" y1="30" x2="245" y2="160" stroke="#fbbf24" strokeWidth="1.5" />
                <text x="270" y="100" textAnchor="middle" fill="#fbbf24" fontSize="12" fontFamily="monospace" transform="rotate(90 270 100)">
                  العمق: {spec.frameDepth} مم
                </text>
              </svg>

              <span className="absolute top-3 left-3 bg-slate-900/80 px-2.5 py-1 rounded text-[11px] font-mono text-cyan-400 border border-slate-800">
                مقطع تفصيلي (Scale 1:1)
              </span>
            </div>

            {/* Spec Characteristics Table */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div>
                <span className="text-slate-500 block">عرض الحلق:</span>
                <strong className="text-white font-mono">{spec.frameWidth} مم</strong>
              </div>
              <div>
                <span className="text-slate-500 block">عمق الحلق:</span>
                <strong className="text-white font-mono">{spec.frameDepth} مم</strong>
              </div>
              <div>
                <span className="text-slate-500 block">عرض الضلفة (ساش):</span>
                <strong className="text-white font-mono">{spec.sashWidth} مم</strong>
              </div>
              <div>
                <span className="text-slate-500 block">وزن المتر الطولي:</span>
                <strong className="text-amber-400 font-mono">{spec.weightPerMeterKg} كغ/م</strong>
              </div>
            </div>

            <button
              onClick={() => {
                onSelectSpec(selectedId);
                onClose();
              }}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>تطبيق هذا البروفيل على التصميم الحالي</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
