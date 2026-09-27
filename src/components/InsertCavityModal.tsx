import React, { useState, useMemo } from 'react';
import { DoorWindowDesign, SashConfig, OpeningType, GlassType } from '../types/cad';
import { 
  DoorOpen, 
  X, 
  Check, 
  Maximize2, 
  Minimize2, 
  Layers, 
  Sliders, 
  Sparkles,
  LayoutGrid
} from 'lucide-react';

interface InsertCavityModalProps {
  isOpen: boolean;
  onClose: () => void;
  design: DoorWindowDesign;
  onUpdateDesign: (updated: DoorWindowDesign) => void;
}

export const InsertCavityModal: React.FC<InsertCavityModalProps> = ({
  isOpen,
  onClose,
  design,
  onUpdateDesign,
}) => {
  const [insertCategory, setInsertCategory] = useState<'door' | 'window'>('window');
  const [sizeMode, setSizeMode] = useState<'fit_cavity' | 'fixed_size'>('fit_cavity');
  const [openingType, setOpeningType] = useState<OpeningType>('sliding_2panel');
  const [glassType, setGlassType] = useState<GlassType>('clear_double');
  const [fixedWidthCm, setFixedWidthCm] = useState(100);
  const [fixedHeightCm, setFixedHeightCm] = useState(120);
  const [selectedBayIndex, setSelectedBayIndex] = useState(0);

  // Compute available cavities/bays from design mullions
  const bays = useMemo(() => {
    const W = design.overallWidthMm;
    const H = design.overallHeightMm;

    const vMulls = design.mullions
      .filter(m => m.orientation === 'vertical')
      .map(m => m.positionMm)
      .sort((a, b) => a - b);
    const hMulls = design.mullions
      .filter(m => m.orientation === 'horizontal')
      .map(m => m.positionMm)
      .sort((a, b) => a - b);

    const xCoords = [0, ...vMulls, W];
    const yCoords = [0, ...hMulls, H];

    const list: Array<{
      index: number;
      label: string;
      xStart: number;
      xEnd: number;
      yStart: number;
      yEnd: number;
      widthMm: number;
      heightMm: number;
    }> = [];

    let count = 0;
    for (let xi = 0; xi < xCoords.length - 1; xi++) {
      for (let yi = 0; yi < yCoords.length - 1; yi++) {
        const xS = xCoords[xi];
        const xE = xCoords[xi + 1];
        const yS = yCoords[yi];
        const yE = yCoords[yi + 1];
        const bw = xE - xS;
        const bh = yE - yS;

        list.push({
          index: count,
          label: `فراغ ${count + 1} (عمود ${xi + 1}، صف ${yi + 1}) - ${Math.round(bw / 10)}×${Math.round(bh / 10)} سم`,
          xStart: xS,
          xEnd: xE,
          yStart: yS,
          yEnd: yE,
          widthMm: bw,
          heightMm: bh,
        });
        count++;
      }
    }

    return list;
  }, [design]);

  if (!isOpen) return null;

  const activeBay = bays[selectedBayIndex] || bays[0];

  const handleApplyInsert = () => {
    if (!activeBay) return;

    let widthRatio = activeBay.widthMm / design.overallWidthMm;
    let heightRatio = activeBay.heightMm / design.overallHeightMm;
    let xRatio = activeBay.xStart / design.overallWidthMm;
    let yRatio = activeBay.yStart / design.overallHeightMm;

    if (sizeMode === 'fixed_size') {
      const fixWMm = fixedWidthCm * 10;
      const fixHMm = fixedHeightCm * 10;
      // Clamp fixed dimensions to not exceed total frame
      const actualWMm = Math.min(design.overallWidthMm, fixWMm);
      const actualHMm = Math.min(design.overallHeightMm, fixHMm);
      widthRatio = actualWMm / design.overallWidthMm;
      heightRatio = actualHMm / design.overallHeightMm;

      // Center inside active bay or frame
      const bayCenterX = (activeBay.xStart + activeBay.xEnd) / 2;
      const bayCenterY = (activeBay.yStart + activeBay.yEnd) / 2;
      xRatio = Math.max(0, (bayCenterX - actualWMm / 2) / design.overallWidthMm);
      yRatio = Math.max(0, (bayCenterY - actualHMm / 2) / design.overallHeightMm);
    }

    const newSash: SashConfig = {
      id: `sash_insert_${Date.now()}`,
      type: openingType,
      xRatio,
      yRatio,
      widthRatio,
      heightRatio,
      glassType,
      isOpen: false,
      openAngle: 0,
      isInsert: true,
      insertCategory,
      insertSizeMode: sizeMode,
      insertFixedDimensionsMm: sizeMode === 'fixed_size' ? { width: fixedWidthCm * 10, height: fixedHeightCm * 10 } : undefined,
    };

    // Replace or add to sashes
    const remaining = design.sashes.filter(s => {
      // Remove overlapping sash in this exact bay if replacing
      const overlapX = Math.abs(s.xRatio - xRatio) < 0.05;
      const overlapY = Math.abs(s.yRatio - yRatio) < 0.05;
      return !(overlapX && overlapY);
    });

    onUpdateDesign({
      ...design,
      sashes: [...remaining, newSash],
      updatedAt: new Date().toISOString(),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 border border-emerald-500/20">
              <DoorOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                إدراج شباك أو باب داخل الفراغ (Insert Window/Door)
              </h3>
              <p className="text-xs text-slate-400">
                إضافة وحدة شباك أو باب داخل تجويف الهيكل مع خيار التناسب التلقائي أو الحجم الثابت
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
        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* 1. Pick Cavity Bay */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-amber-400 flex items-center gap-1.5">
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>1. اختيار فراغ التجويف المستهدف:</span>
            </span>

            <select
              value={selectedBayIndex}
              onChange={(e) => setSelectedBayIndex(parseInt(e.target.value) || 0)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-medium text-xs"
            >
              {bays.map((bay) => (
                <option key={bay.index} value={bay.index}>
                  {bay.label}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Insert Category (Door or Window) */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
            <span className="font-bold text-emerald-400 flex items-center gap-1.5">
              <DoorOpen className="w-3.5 h-3.5" />
              <span>2. نوع الوحدة المدرجة:</span>
            </span>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setInsertCategory('window');
                  setOpeningType('sliding_2panel');
                }}
                className={`p-3 rounded-xl border text-center transition font-bold flex flex-col items-center gap-1 ${
                  insertCategory === 'window'
                    ? 'bg-cyan-950/50 border-cyan-500 text-cyan-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <span>شباك ألومنيوم / خشب</span>
                <span className="text-[10px] text-slate-500 font-normal">سحاب، قلاب، مفصلي، ثابت</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setInsertCategory('door');
                  setOpeningType('hinged_right');
                }}
                className={`p-3 rounded-xl border text-center transition font-bold flex flex-col items-center gap-1 ${
                  insertCategory === 'door'
                    ? 'bg-amber-950/50 border-amber-500 text-amber-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <span>باب داخلي / مدخل</span>
                <span className="text-[10px] text-slate-500 font-normal">مفصلي سنجل، دبل فرنسي، سحاب</span>
              </button>
            </div>
          </div>

          {/* 3. Sizing Mode (Fit Cavity vs Fixed Size) */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="font-bold text-amber-400 flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5" />
              <span>3. آلية تحديد الحجم والأبعاد:</span>
            </span>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSizeMode('fit_cavity')}
                className={`p-3 rounded-xl border text-right transition flex flex-col gap-1 ${
                  sizeMode === 'fit_cavity'
                    ? 'bg-emerald-950/50 border-emerald-500 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-1 font-bold">
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>يتناسب حجمه مع الفراغ تلقائياً</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  يمتد ليغطي كامل فتحة التجويف المختار ({Math.round(activeBay?.widthMm / 10)}×{Math.round(activeBay?.heightMm / 10)} سم)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSizeMode('fixed_size')}
                className={`p-3 rounded-xl border text-right transition flex flex-col gap-1 ${
                  sizeMode === 'fixed_size'
                    ? 'bg-purple-950/50 border-purple-500 text-purple-300'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-1 font-bold">
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>ثابت الحجم (مقاس مخصص)</span>
                </div>
                <span className="text-[10px] text-slate-400">
                  تحديد أبعاد دقيقة ثابتة بالسنتيمتر للوحدة المدرجة
                </span>
              </button>
            </div>

            {/* Inputs for fixed size */}
            {sizeMode === 'fixed_size' && (
              <div className="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-3 animate-in fade-in">
                <div>
                  <label className="text-slate-400 block mb-1">العرض الثابت (سم):</label>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5">
                    <input
                      type="number"
                      min="20"
                      max="400"
                      value={fixedWidthCm}
                      onChange={(e) => setFixedWidthCm(parseFloat(e.target.value) || 20)}
                      className="w-full bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    />
                    <span className="text-slate-500 font-mono text-[10px]">سم</span>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">الارتفاع الثابت (سم):</label>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5">
                    <input
                      type="number"
                      min="20"
                      max="400"
                      value={fixedHeightCm}
                      onChange={(e) => setFixedHeightCm(parseFloat(e.target.value) || 20)}
                      className="w-full bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    />
                    <span className="text-slate-500 font-mono text-[10px]">سم</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. Opening Type & Glass */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="font-bold text-cyan-400 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5" />
              <span>4. تفاصيل حركة الضلفة والزجاج:</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">حركة الفتح:</label>
                <select
                  value={openingType}
                  onChange={(e) => setOpeningType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                >
                  {insertCategory === 'door' ? (
                    <>
                      <option value="hinged_right">باب مفصلي يمين (Hinged Right)</option>
                      <option value="hinged_left">باب مفصلي يسار (Hinged Left)</option>
                      <option value="double_door_french">باب دبل فرنسي ضلفتين (French Double)</option>
                      <option value="sliding_2panel">باب سحاب ضلفتين</option>
                    </>
                  ) : (
                    <>
                      <option value="sliding_2panel">سحاب ضلفتين (Sliding 2-Panel)</option>
                      <option value="sliding_4panel">سحاب 4 ضلف سنتر</option>
                      <option value="awning_top">شباك قلاب علوي (Top Awning)</option>
                      <option value="tilt_and_turn">تلت آند تيرن قلاب ومفصلي</option>
                      <option value="hinged_right">شباك مفصلي يمين</option>
                      <option value="hinged_left">شباك مفصلي يسار</option>
                      <option value="fixed">ثابت بدون فتح (Fixed)</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">نوع الحشوة أو الزجاج:</label>
                <select
                  value={glassType}
                  onChange={(e) => setGlassType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                >
                  <option value="clear_double">دبل جلاس شفاف عازل 24مم</option>
                  <option value="tinted_reflective_blue">أزرق عاكس للشمس دبل</option>
                  <option value="tinted_reflective_grey">رمادي عاكس معماري دبل</option>
                  <option value="frosted_privacy">زجاج مثلج معتم للخصوصية</option>
                  <option value="wood_panel_solid">حشوة خشبية / ألومنيوم صلبة</option>
                  <option value="wood_slats">شرائح لوفر مهواة</option>
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleApplyInsert}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl transition shadow-lg shadow-emerald-600/20 flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>إدراج الوحدة في الفراغ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
