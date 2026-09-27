import React, { useState, useMemo } from 'react';
import { DoorWindowDesign, MullionDivider, SashConfig, OpeningType, GlassType, ProfileFinish } from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { 
  Sliders, 
  X, 
  Check, 
  Plus, 
  Trash2, 
  Eye, 
  Sparkles, 
  Layers, 
  Box, 
  Maximize, 
  Minimize,
  DoorOpen,
  LayoutGrid
} from 'lucide-react';

interface CustomModelWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateDesign: (newDesign: DoorWindowDesign) => void;
}

export const CustomModelWizard: React.FC<CustomModelWizardProps> = ({
  isOpen,
  onClose,
  onCreateDesign,
}) => {
  // Wizard Form State (measurements in Centimeters, converted to mm for CAD)
  const [nameAr, setNameAr] = useState('شباك مخصص عالي الدقة');
  const [category, setCategory] = useState<'window' | 'door' | 'curtain_wall' | 'partition'>('window');
  const [widthCm, setWidthCm] = useState(160); // 160 cm
  const [heightCm, setHeightCm] = useState(140); // 140 cm
  const [profileSpecId, setProfileSpecId] = useState('alu_jumbo_100');
  const [profileFinish, setProfileFinish] = useState<ProfileFinish>('alu_black_matte');
  const [hasArch, setHasArch] = useState(false);
  const [archHeightCm, setArchHeightCm] = useState(30);
  const [kickplateHeightCm, setKickplateHeightCm] = useState(0); // Lower solid panel height

  // Vertical Mullions list (in cm from left)
  const [verticalPositionsCm, setVerticalPositionsCm] = useState<number[]>([80]); // e.g. center division
  // Horizontal Mullions list (in cm from bottom)
  const [horizontalPositionsCm, setHorizontalPositionsCm] = useState<number[]>([]);

  // Default opening type & glass
  const [defaultOpeningType, setDefaultOpeningType] = useState<OpeningType>('sliding_2panel');
  const [defaultGlassType, setDefaultGlassType] = useState<GlassType>('clear_double');

  const activeSpec = useMemo(() => {
    return PROFILE_SYSTEMS.find(p => p.id === profileSpecId) || PROFILE_SYSTEMS[0];
  }, [profileSpecId]);

  if (!isOpen) return null;

  // Conversion
  const widthMm = Math.round(widthCm * 10);
  const heightMm = Math.round(heightCm * 10);
  const archHeightMm = Math.round(archHeightCm * 10);

  // Add Mullion handlers
  const handleAddVerticalMullion = () => {
    const nextPos = Math.round(widthCm / (verticalPositionsCm.length + 2) * (verticalPositionsCm.length + 1));
    setVerticalPositionsCm([...verticalPositionsCm, nextPos].sort((a, b) => a - b));
  };

  const handleRemoveVerticalMullion = (idx: number) => {
    setVerticalPositionsCm(verticalPositionsCm.filter((_, i) => i !== idx));
  };

  const handleUpdateVerticalPos = (idx: number, val: number) => {
    const clamped = Math.max(10, Math.min(widthCm - 10, val));
    const next = [...verticalPositionsCm];
    next[idx] = clamped;
    setVerticalPositionsCm(next.sort((a, b) => a - b));
  };

  const handleAddHorizontalMullion = () => {
    const nextPos = Math.round(heightCm / (horizontalPositionsCm.length + 2) * (horizontalPositionsCm.length + 1));
    setHorizontalPositionsCm([...horizontalPositionsCm, nextPos].sort((a, b) => a - b));
  };

  const handleRemoveHorizontalMullion = (idx: number) => {
    setHorizontalPositionsCm(horizontalPositionsCm.filter((_, i) => i !== idx));
  };

  const handleUpdateHorizontalPos = (idx: number, val: number) => {
    const clamped = Math.max(10, Math.min(heightCm - 10, val));
    const next = [...horizontalPositionsCm];
    next[idx] = clamped;
    setHorizontalPositionsCm(next.sort((a, b) => a - b));
  };

  // Generate the custom design object
  const handleBuildCustomDesign = () => {
    const mullions: MullionDivider[] = [];

    verticalPositionsCm.forEach((posCm, i) => {
      mullions.push({
        id: `mul_v_${Date.now()}_${i}`,
        orientation: 'vertical',
        positionMm: Math.round(posCm * 10),
        thicknessMm: activeSpec.mullionWidth || 50,
      });
    });

    horizontalPositionsCm.forEach((posCm, i) => {
      mullions.push({
        id: `mul_h_${Date.now()}_${i}`,
        orientation: 'horizontal',
        positionMm: Math.round(posCm * 10),
        thicknessMm: activeSpec.mullionWidth || 50,
      });
    });

    // Calculate grid bays for sashes
    const xBounds = [0, ...verticalPositionsCm.map(c => c * 10), widthMm];
    const yBounds = [0, ...horizontalPositionsCm.map(c => c * 10), heightMm];

    const sashes: SashConfig[] = [];
    for (let xi = 0; xi < xBounds.length - 1; xi++) {
      for (let yi = 0; yi < yBounds.length - 1; yi++) {
        const xStart = xBounds[xi];
        const xEnd = xBounds[xi + 1];
        const yStart = yBounds[yi];
        const yEnd = yBounds[yi + 1];

        const bayW = xEnd - xStart;
        const bayH = yEnd - yStart;

        // Check if bottom bay should be kickplate/wood solid panel
        const isBottomPanel = kickplateHeightCm > 0 && yStart < (kickplateHeightCm * 10);

        sashes.push({
          id: `sash_custom_${xi}_${yi}_${Date.now()}`,
          type: isBottomPanel ? 'fixed' : defaultOpeningType,
          xRatio: xStart / widthMm,
          yRatio: yStart / heightMm,
          widthRatio: bayW / widthMm,
          heightRatio: bayH / heightMm,
          glassType: isBottomPanel ? 'wood_panel_solid' : defaultGlassType,
          isOpen: false,
          openAngle: 0,
        });
      }
    }

    const newDesign: DoorWindowDesign = {
      id: `custom_design_${Date.now()}`,
      name: nameAr,
      nameAr,
      category,
      overallWidthMm: widthMm,
      overallHeightMm: heightMm,
      profileSpecId,
      profileFinish,
      hasArch,
      archHeightMm: hasArch ? archHeightMm : undefined,
      mullions,
      sashes,
      hardware: [
        {
          id: 'hw_1',
          name: 'طقم مساكة فاخرة',
          nameAr: 'طقم مساكة وقفل أوتوماتيكي',
          category: 'handle',
          quantity: 2,
          unitPrice: 45,
          unit: 'طقم',
        },
        {
          id: 'hw_2',
          name: 'كفرات سحاب دبل رولمان بلي',
          nameAr: 'عجلات سحاب ثقيلة',
          category: 'roller',
          quantity: 4,
          unitPrice: 22,
          unit: 'حبة',
        },
        {
          id: 'hw_3',
          name: 'شريط كوتشوك EPDM مانع للغبار والماء',
          nameAr: 'ربل مانع تسريب ألماني',
          category: 'gasket',
          quantity: Math.round((widthMm + heightMm) * 2 / 1000),
          unitPrice: 4.5,
          unit: 'متر',
        }
      ],
      notes: `تصميم مخصص تم إنشاؤه بدقة: ${widthCm}×${heightCm} سم - عدد ${verticalPositionsCm.length} قواطع رأسية و ${horizontalPositionsCm.length} قواطع أفقية`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onCreateDesign(newDesign);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-400 border border-amber-500/20">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                مخصص النماذج الهندسي الشامل (Custom CAD Generator)
              </h3>
              <p className="text-xs text-slate-400">
                تخصيص كامل للأبعاد بالسنتيمتر، أماكن وتفريعات القواطع، نوع الفتح، والزجاج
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

        {/* Modal Body: Split into Form Controls and Live CAD 2D Preview */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left / Center: Controls (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Basic Info & Category */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5" />
                <span>1. البيانات الأساسية ونوع العنصر</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">اسم النموذج / التسمية:</label>
                  <input
                    type="text"
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs"
                    placeholder="مثال: شباك سحاب مجلس"
                  />
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">التصنيف:</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs"
                  >
                    <option value="window">شباك ألومنيوم / خشب (Window)</option>
                    <option value="door">باب مفصلي أو سحاب (Door)</option>
                    <option value="curtain_wall">واجهة زجاجية كرتن وول (Curtain Wall)</option>
                    <option value="partition">قاطع داخلي / بارتشن (Partition)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 2. Dimensions in Centimeters */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Maximize className="w-3.5 h-3.5" />
                <span>2. الأبعاد الإجمالية بالسنتيمتر (cm)</span>
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">
                    العرض الإجمالي (سم):
                  </label>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5">
                    <input
                      type="number"
                      min="30"
                      max="1000"
                      step="0.5"
                      value={widthCm}
                      onChange={(e) => setWidthCm(parseFloat(e.target.value) || 30)}
                      className="w-full bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    />
                    <span className="text-slate-500 font-mono text-[10px]">سم</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                    = {widthMm} مم
                  </span>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">
                    الارتفاع الإجمالي (سم):
                  </label>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5">
                    <input
                      type="number"
                      min="30"
                      max="600"
                      step="0.5"
                      value={heightCm}
                      onChange={(e) => setHeightCm(parseFloat(e.target.value) || 30)}
                      className="w-full bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    />
                    <span className="text-slate-500 font-mono text-[10px]">سم</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                    = {heightMm} مم
                  </span>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">
                    جلسة / بانيل سفلي (سم):
                  </label>
                  <div className="flex items-center gap-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5">
                    <input
                      type="number"
                      min="0"
                      max="200"
                      step="1"
                      value={kickplateHeightCm}
                      onChange={(e) => setKickplateHeightCm(parseFloat(e.target.value) || 0)}
                      className="w-full bg-transparent text-white font-mono font-bold text-xs focus:outline-none"
                    />
                    <span className="text-slate-500 font-mono text-[10px]">سم</span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                    {kickplateHeightCm > 0 ? `${kickplateHeightCm * 10} مم حشوة صلبة` : 'بدون جلسة'}
                  </span>
                </div>
              </div>

              {/* Arch Toggle */}
              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={hasArch}
                    onChange={(e) => setHasArch(e.target.checked)}
                    className="rounded accent-amber-500 w-4 h-4 cursor-pointer"
                  />
                  <span className="text-slate-300 font-medium">قوس علوي ديكوري (Curved Arch Top)</span>
                </label>

                {hasArch && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400 text-[11px]">ارتفاع القوس:</span>
                    <input
                      type="number"
                      min="10"
                      max="100"
                      value={archHeightCm}
                      onChange={(e) => setArchHeightCm(parseFloat(e.target.value) || 10)}
                      className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-white font-mono text-xs"
                    />
                    <span className="text-slate-500 font-mono text-[10px]">سم</span>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Profiles System & Finish */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>3. قطاع الألومنيوم والخامة / الصبغة</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">نظام القطاع الهندسي:</label>
                  <select
                    value={profileSpecId}
                    onChange={(e) => setProfileSpecId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs"
                  >
                    {PROFILE_SYSTEMS.map(spec => (
                      <option key={spec.id} value={spec.id}>
                        {spec.nameAr} ({spec.series})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">الدهان والخامة:</label>
                  <select
                    value={profileFinish}
                    onChange={(e) => setProfileFinish(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs"
                  >
                    <option value="alu_black_matte">أسود مطفي ملوكي (Royal Matte Black)</option>
                    <option value="alu_white">أبيض ناصع معالج (Powder White)</option>
                    <option value="alu_silver_anodized">فضي مأنودز طبيعي (Silver Anodized)</option>
                    <option value="alu_champagne">شامبين مذهب فاخر (Champagne Bronze)</option>
                    <option value="alu_bronze">برونز داكن معماري (Architectural Bronze)</option>
                    <option value="alu_wood_effect">تأثير خشب مقنو حراري (Sublimation Wood)</option>
                    <option value="wood_oak">خشب سنديان طبيعي (Natural Oak)</option>
                    <option value="wood_walnut">خشب جوز فاخر (Walnut)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 4. Mullions Divisions (Vertical & Horizontal Cuts) */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>4. تفاصيل القواطع وتقسيمات الفراغ (Mullions & Cuts)</span>
                </span>
              </div>

              {/* Vertical Mullions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">القواطع الرأسية (Vertical Mullions):</span>
                  <button
                    type="button"
                    onClick={handleAddVerticalMullion}
                    className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 text-[11px] font-bold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>إضافة قاطع رأسي</span>
                  </button>
                </div>

                {verticalPositionsCm.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic">بدون قواطع رأسية (فراغ واحد كامل بالعرض)</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {verticalPositionsCm.map((pos, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-1.5 bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg text-xs">
                        <span className="text-slate-400 text-[10px]">ق{idx + 1}:</span>
                        <input
                          type="number"
                          step="0.5"
                          value={pos}
                          onChange={(e) => handleUpdateVerticalPos(idx, parseFloat(e.target.value) || 0)}
                          className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                        />
                        <span className="text-slate-500 font-mono text-[10px]">سم</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveVerticalMullion(idx)}
                          className="text-slate-500 hover:text-red-400 p-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Horizontal Mullions */}
              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">القواطع الأفقية (Horizontal Mullions):</span>
                  <button
                    type="button"
                    onClick={handleAddHorizontalMullion}
                    className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 text-[11px] font-bold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>إضافة قاطع أفقي</span>
                  </button>
                </div>

                {horizontalPositionsCm.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic">بدون قواطع أفقية (فراغ واحد كامل بالارتفاع)</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {horizontalPositionsCm.map((pos, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-1.5 bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg text-xs">
                        <span className="text-slate-400 text-[10px]">أ{idx + 1}:</span>
                        <input
                          type="number"
                          step="0.5"
                          value={pos}
                          onChange={(e) => handleUpdateHorizontalPos(idx, parseFloat(e.target.value) || 0)}
                          className="w-16 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center text-white font-mono text-xs"
                        />
                        <span className="text-slate-500 font-mono text-[10px]">سم</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveHorizontalMullion(idx)}
                          className="text-slate-500 hover:text-red-400 p-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 5. Default Opening Type & Glass */}
            <div className="bg-slate-950/80 p-4 rounded-xl border border-slate-800 space-y-3">
              <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                <DoorOpen className="w-3.5 h-3.5" />
                <span>5. نوع حركة الفتح ونوع الزجاج للفراغات</span>
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">نوع حركة الفتح الأساسية:</label>
                  <select
                    value={defaultOpeningType}
                    onChange={(e) => setDefaultOpeningType(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs"
                  >
                    <option value="sliding_2panel">سحاب ضلفتين متساويتين (2-Track Sliding)</option>
                    <option value="sliding_4panel">سحاب 4 ضلف سنتر (4-Panel Center)</option>
                    <option value="hinged_right">مفصلي يمين (Hinged Right)</option>
                    <option value="hinged_left">مفصلي يسار (Hinged Left)</option>
                    <option value="double_door_french">باب دبل مفصلي فرنسي (Double Door)</option>
                    <option value="awning_top">قلاب علوي (Top Awning)</option>
                    <option value="tilt_and_turn">تلت آند تيرن قلاب ومفصلي (Tilt & Turn)</option>
                    <option value="fixed">ثابت بدون فتح (Fixed Architectural)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">نوع الزجاج والحشوة:</label>
                  <select
                    value={defaultGlassType}
                    onChange={(e) => setDefaultGlassType(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white text-xs"
                  >
                    <option value="clear_double">دبل جلاس شفاف عازل 24مم (Double Glazed)</option>
                    <option value="tinted_reflective_blue">أزرق عاكس للشمس دبل (Reflective Blue)</option>
                    <option value="tinted_reflective_grey">رمادي عاكس معماري دبل (Reflective Grey)</option>
                    <option value="clear_single">سنجل شفاف 6مم (Single 6mm)</option>
                    <option value="frosted_privacy">زجاج مثلج معتم للخصوصية (Frosted)</option>
                    <option value="wood_panel_solid">حشوة خشبية / ألومنيوم صلبة (Solid Panel)</option>
                    <option value="wood_slats">شرائح لوفر مهواة (Louvers)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live CAD 2D Visual Preview (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex-1 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  <span>معاينة هندسية تفاعلية للنموذج (CAD Preview)</span>
                </span>
                <span className="text-[11px] font-mono text-amber-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                  {widthCm} × {heightCm} سم
                </span>
              </div>

              {/* SVG 2D Schematic with Dimension Ticks */}
              <div className="flex-1 min-h-[260px] bg-slate-900 rounded-xl p-3 flex items-center justify-center relative overflow-hidden border border-slate-800">
                <svg
                  viewBox={`-80 -80 ${widthMm + 160} ${heightMm + 160}`}
                  className="w-full h-full max-h-[320px] drop-shadow-md select-none"
                >
                  {/* Outer Frame */}
                  <rect
                    x="0"
                    y="0"
                    width={widthMm}
                    height={heightMm}
                    fill="#1e293b"
                    stroke="#475569"
                    strokeWidth="35"
                  />

                  {/* Kickplate lower area if any */}
                  {kickplateHeightCm > 0 && (
                    <rect
                      x="40"
                      y={heightMm - kickplateHeightCm * 10}
                      width={widthMm - 80}
                      height={kickplateHeightCm * 10 - 40}
                      fill="#78350f"
                      stroke="#92400e"
                      strokeWidth="10"
                      opacity="0.85"
                    />
                  )}

                  {/* Vertical Mullions */}
                  {verticalPositionsCm.map((pos, idx) => (
                    <line
                      key={`vm_${idx}`}
                      x1={pos * 10}
                      y1="20"
                      x2={pos * 10}
                      y2={heightMm - 20}
                      stroke="#f59e0b"
                      strokeWidth="28"
                      strokeLinecap="round"
                    />
                  ))}

                  {/* Horizontal Mullions */}
                  {horizontalPositionsCm.map((pos, idx) => (
                    <line
                      key={`hm_${idx}`}
                      x1="20"
                      y1={heightMm - pos * 10}
                      x2={widthMm - 20}
                      y2={heightMm - pos * 10}
                      stroke="#f59e0b"
                      strokeWidth="28"
                      strokeLinecap="round"
                    />
                  ))}

                  {/* Arch decoration if toggled */}
                  {hasArch && (
                    <path
                      d={`M 0 0 Q ${widthMm / 2} ${-archHeightMm * 1.5} ${widthMm} 0 Z`}
                      fill="rgba(56, 189, 248, 0.15)"
                      stroke="#38bdf8"
                      strokeWidth="25"
                    />
                  )}

                  {/* Top Width Dimension Line & Text */}
                  <line
                    x1="0"
                    y1="-40"
                    x2={widthMm}
                    y2="-40"
                    stroke="#38bdf8"
                    strokeWidth="12"
                  />
                  <line x1="0" y1="-55" x2="0" y2="-25" stroke="#38bdf8" strokeWidth="12" />
                  <line x1={widthMm} y1="-55" x2={widthMm} y2="-25" stroke="#38bdf8" strokeWidth="12" />
                  <text
                    x={widthMm / 2}
                    y="-55"
                    fill="#38bdf8"
                    fontSize="50"
                    fontFamily="Cairo, sans-serif"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {widthCm} سم ({widthMm} مم)
                  </text>

                  {/* Right Height Dimension Line & Text */}
                  <line
                    x1={widthMm + 40}
                    y1="0"
                    x2={widthMm + 40}
                    y2={heightMm}
                    stroke="#38bdf8"
                    strokeWidth="12"
                  />
                  <line x1={widthMm + 25} y1="0" x2={widthMm + 55} y2="0" stroke="#38bdf8" strokeWidth="12" />
                  <line x1={widthMm + 25} y1={heightMm} x2={widthMm + 55} y2={heightMm} stroke="#38bdf8" strokeWidth="12" />
                  <text
                    x={widthMm + 55}
                    y={heightMm / 2}
                    fill="#38bdf8"
                    fontSize="50"
                    fontFamily="Cairo, sans-serif"
                    fontWeight="bold"
                    textAnchor="start"
                    dominantBaseline="middle"
                  >
                    {heightCm} سم ({heightMm} مم)
                  </text>
                </svg>
              </div>

              {/* Summary Stats */}
              <div className="mt-3 p-3 bg-slate-900/60 rounded-lg border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>المساحة الإجمالية:</span>
                  <span className="font-mono text-white font-bold">
                    {((widthCm * heightCm) / 10000).toFixed(2)} م²
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>إجمالي القواطع الداخلية:</span>
                  <span className="font-mono text-amber-400 font-bold">
                    {verticalPositionsCm.length + horizontalPositionsCm.length} قواطع
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>عدد الفراغات المتولدة:</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {(verticalPositionsCm.length + 1) * (horizontalPositionsCm.length + 1)} فراغ
                  </span>
                </div>
              </div>
            </div>

            {/* Create Button */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="w-1/3 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition"
              >
                إلغاء
              </button>

              <button
                type="button"
                onClick={handleBuildCustomDesign}
                className="w-2/3 flex items-center justify-center gap-2 py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-xl text-xs transition shadow-lg shadow-amber-500/20"
              >
                <Sparkles className="w-4 h-4" />
                <span>إنشاء وتطبيق النموذج المخصص</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
