import React, { useState, useMemo } from 'react';
import { 
  CutPiece, 
  DoorWindowDesign, 
  LinearCutPlan, 
  OptimizationResult, 
  Sheet2DPlan, 
  SheetCutPiece2D 
} from '../types/cad';
import { extractCutsFromDesign, optimizeLinearCutting, optimize2DSheetCutting } from '../utils/optimizer';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { 
  Scissors, 
  Plus, 
  Trash2, 
  RefreshCw, 
  FileSpreadsheet, 
  Printer, 
  CheckCircle2, 
  AlertTriangle,
  Layers,
  ChevronDown
} from 'lucide-react';

interface CuttingOptimizerProps {
  design: DoorWindowDesign;
}

export const CuttingOptimizer: React.FC<CuttingOptimizerProps> = ({ design }) => {
  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];

  // Optimization Parameters
  const [activeTab, setActiveTab] = useState<'1d_profiles' | '2d_sheets'>('1d_profiles');
  const [barLengthMm, setBarLengthMm] = useState<number>(spec.standardBarLengthMm || 6000);
  const [bladeKerfMm, setBladeKerfMm] = useState<number>(4);
  const [sheetWidthMm, setSheetWidthMm] = useState<number>(2440);
  const [sheetHeightMm, setSheetHeightMm] = useState<number>(1220);

  // Profile Cuts List (Initialized from design)
  const initialCuts = useMemo(() => extractCutsFromDesign(design), [design]);
  const [cuts, setCuts] = useState<CutPiece[]>(initialCuts);

  // New Cut row state
  const [newLabel, setNewLabel] = useState('');
  const [newLength, setNewLength] = useState<number>(1200);
  const [newQuantity, setNewQuantity] = useState<number>(1);
  const [newAngle, setNewAngle] = useState<number>(45);

  // Re-sync with design if requested
  const handleResetToDesign = () => {
    setCuts(extractCutsFromDesign(design));
  };

  // Add custom piece
  const handleAddCutPiece = () => {
    if (!newLength || newLength <= 0) return;
    const newPiece: CutPiece = {
      id: `custom_${Date.now()}`,
      profileName: spec.name,
      profileNameAr: spec.nameAr,
      lengthMm: newLength,
      quantity: newQuantity,
      angleLeftDeg: newAngle,
      angleRightDeg: newAngle,
      componentType: 'sash',
      label: newLabel.trim() || `قطعة مخصصة (${newLength} مم)`,
    };
    setCuts([...cuts, newPiece]);
    setNewLabel('');
  };

  // Remove piece
  const handleRemovePiece = (id: string) => {
    setCuts(cuts.filter(c => c.id !== id));
  };

  // Update piece quantity
  const handleUpdateQuantity = (id: string, q: number) => {
    setCuts(cuts.map(c => c.id === id ? { ...c, quantity: Math.max(1, q) } : c));
  };

  // Run 1D Linear Optimization
  const optimizationResult: OptimizationResult = useMemo(() => {
    return optimizeLinearCutting(cuts, barLengthMm, bladeKerfMm);
  }, [cuts, barLengthMm, bladeKerfMm]);

  // Wood sheet pieces
  const woodPieces: SheetCutPiece2D[] = useMemo(() => {
    const fw = spec.frameWidth;
    const W = design.overallWidthMm;
    const H = design.overallHeightMm;

    return design.sashes.map((s, idx) => {
      const bayW = Math.round((W - 2 * fw) * s.widthRatio);
      const bayH = Math.round((H - 2 * fw) * s.heightRatio);
      return {
        id: s.id,
        label: `لوح حشوة/زجاج ضلفة #${idx + 1}`,
        widthMm: bayW,
        heightMm: bayH,
        quantity: 1,
      };
    });
  }, [design, spec]);

  // Run 2D Sheet Optimization
  const sheetPlans: Sheet2DPlan[] = useMemo(() => {
    return optimize2DSheetCutting(woodPieces, sheetWidthMm, sheetHeightMm, bladeKerfMm);
  }, [woodPieces, sheetWidthMm, sheetHeightMm, bladeKerfMm]);

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-3 sm:p-4 space-y-6 pb-28 min-h-0">
      {/* Top Header & Mode Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                خوارزمية التحسين والقص الذكي بأقل نسبة هدر
              </h2>
              <p className="text-xs text-slate-400">
                حساب التوزيع الهندسي للقص على البارات والألواح لتقليل الفاقد وتوفير التكاليف
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('1d_profiles')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${activeTab === '1d_profiles' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'}`}
          >
            قص مقاطع الألمنيوم والخشب الطولية (1D)
          </button>
          <button
            onClick={() => setActiveTab('2d_sheets')}
            className={`px-3 py-1.5 rounded-md font-bold transition ${activeTab === '2d_sheets' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'}`}
          >
            قص ألواح الخشب والألواح المسطحة (2D Nesting)
          </button>
        </div>
      </div>

      {activeTab === '1d_profiles' ? (
        <>
          {/* Settings & Parameters Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">طول بار الألمنيوم القياسي (ملم):</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={barLengthMm}
                  onChange={(e) => setBarLengthMm(Math.max(1000, parseInt(e.target.value) || 6000))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-amber-300 font-mono font-bold"
                  step="100"
                />
                <button
                  onClick={() => setBarLengthMm(6000)}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-300"
                  title="الافتراضي 6000 مم (6 أمتار)"
                >
                  6m
                </button>
                <button
                  onClick={() => setBarLengthMm(6500)}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-300"
                  title="6500 مم"
                >
                  6.5m
                </button>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">سماكة نصل منشار القص (Kerf):</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={bladeKerfMm}
                  onChange={(e) => setBladeKerfMm(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                  step="1"
                />
                <span className="text-slate-500 font-mono">مم</span>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">نظام المقاطع المطبق:</label>
              <div className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 truncate">
                {spec.nameAr}
              </div>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleResetToDesign}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-medium transition"
              >
                <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                <span>إعادة استيراد مقاسات التصميم الحالي</span>
              </button>
            </div>
          </div>

          {/* Key Optimization KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400">إجمالي البارات المطلوبة (6م)</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-amber-400 font-mono">
                  {optimizationResult.totalBarsRequired}
                </span>
                <span className="text-xs text-slate-500">بار ألمنيوم</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {((optimizationResult.totalBarsRequired * barLengthMm) / 1000).toFixed(1)} متر طولي
              </p>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400">نسبة الهدر المتبقي (Scrap)</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className={`text-2xl font-black font-mono ${optimizationResult.scrapPercentage <= 8 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {optimizationResult.scrapPercentage}%
                </span>
                <span className="text-xs text-slate-500">من إجمالي المادة</span>
              </div>
              <p className="text-[11px] text-emerald-500 mt-1 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>تحسين فائق للقص</span>
              </p>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400">سقطات صالحة للاستخدام مستقبلاً</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-cyan-400 font-mono">
                  {optimizationResult.reusableOffcutsCount}
                </span>
                <span className="text-xs text-slate-500">قطعة (&gt; 80سم)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                لا تعتبر خسارة، يمكن إعادة تدويرها
              </p>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-xl border border-slate-800">
              <span className="text-xs text-slate-400">الوزن الإجمالي التقريبي</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-purple-400 font-mono">
                  {((optimizationResult.totalProfileLengthUsedMm / 1000) * spec.weightPerMeterKg).toFixed(1)}
                </span>
                <span className="text-xs text-slate-500">كيلوغرام (كغ)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                كثافة: {spec.weightPerMeterKg} كغ/متر
              </p>
            </div>
          </div>

          {/* Visual Bar Cutting Diagrams (مخططات قص البارات) */}
          <div className="bg-slate-900/80 p-5 rounded-xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>مخطط توزيع القص على البارات (Cutting Layout)</span>
              </h3>
              <span className="text-xs text-slate-400">
                طول كل بار: {barLengthMm} مم
              </span>
            </div>

            <div className="space-y-4">
              {optimizationResult.plans.map((plan) => (
                <div key={plan.barIndex} className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-400">
                      بار رقم #{plan.barIndex} (Bar #{plan.barIndex})
                    </span>
                    <div className="flex items-center gap-3 text-slate-400 font-mono">
                      <span>المستخدم: <strong className="text-white">{plan.usedLengthMm} مم</strong></span>
                      <span>•</span>
                      <span>
                        المتبقي/الهدر: 
                        <strong className={plan.remainingScrapMm >= 800 ? ' text-cyan-400' : ' text-rose-400'}>
                          {' '}{plan.remainingScrapMm} مم {plan.remainingScrapMm >= 800 ? '(صالحة للاستخدام)' : '(سقطة/تالف)'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Graphical Bar Representation */}
                  <div className="relative w-full h-11 bg-slate-900 rounded-md overflow-hidden flex border border-slate-700 shadow-inner">
                    {plan.pieces.map((piece, pIdx) => {
                      const widthPercent = (piece.lengthMm / plan.standardLengthMm) * 100;
                      return (
                        <div
                          key={piece.pieceId}
                          style={{
                            width: `${widthPercent}%`,
                            backgroundColor: piece.color,
                          }}
                          className="relative h-full flex flex-col items-center justify-center text-[10px] font-bold text-white border-r border-slate-950/80 hover:brightness-110 transition group px-1 truncate"
                          title={`${piece.label} - ${piece.lengthMm} مم (زاوية ${piece.angleLeftDeg}° / ${piece.angleRightDeg}°)`}
                        >
                          <span className="truncate max-w-full drop-shadow">
                            {piece.lengthMm}mm
                          </span>
                          <span className="text-[9px] opacity-80 truncate max-w-full">
                            ∠{piece.angleLeftDeg}°
                          </span>
                        </div>
                      );
                    })}

                    {/* Remaining Scrap Piece */}
                    {plan.remainingScrapMm > 0 && (
                      <div
                        style={{
                          width: `${(plan.remainingScrapMm / plan.standardLengthMm) * 100}%`,
                        }}
                        className={`h-full flex items-center justify-center text-[10px] font-mono text-slate-400 px-1 truncate ${plan.remainingScrapMm >= 800 ? 'bg-cyan-950/40 border border-cyan-800/40' : 'bg-slate-800/50'}`}
                        title={`المتبقي: ${plan.remainingScrapMm} مم`}
                      >
                        {plan.remainingScrapMm > 200 && `${plan.remainingScrapMm}mm`}
                      </div>
                    )}
                  </div>

                  {/* Details of cuts inside this bar */}
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                    {plan.pieces.map((p, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800 font-mono">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                        <span>{p.label}:</span>
                        <strong className="text-white">{p.lengthMm}مم</strong>
                        <span className="text-amber-400">({p.angleLeftDeg}°/{p.angleRightDeg}°)</span>
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cuts Management Table */}
          <div className="bg-slate-900/80 p-5 rounded-xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white">
                جدول مقاسات القص المستخرجة من التصميم (Cut List)
              </h3>
              <span className="text-xs text-slate-400">
                إجمالي القطع: {cuts.reduce((a, b) => a + b.quantity, 0)} قطعة
              </span>
            </div>

            {/* Quick Add Row */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs">
              <input
                type="text"
                placeholder="اسم القطعة (مثلاً: قاطع إضافي)..."
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
              />
              <div className="flex items-center gap-1">
                <span className="text-slate-400">الطول:</span>
                <input
                  type="number"
                  placeholder="الطول بالمليمتر"
                  value={newLength}
                  onChange={(e) => setNewLength(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                />
              </div>
              <div className="flex items-center gap-1">
                <span className="text-slate-400">العدد:</span>
                <input
                  type="number"
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                  min="1"
                />
              </div>
              <div className="flex items-center gap-1">
                <span className="text-slate-400">الزاوية:</span>
                <select
                  value={newAngle}
                  onChange={(e) => setNewAngle(parseInt(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5 text-white"
                >
                  <option value={45}>45° (شطف زاوية)</option>
                  <option value={90}>90° (قاطع قائم)</option>
                </select>
              </div>
              <button
                onClick={handleAddCutPiece}
                className="flex items-center justify-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded font-bold transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة قطعة</span>
              </button>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/50">
                    <th className="py-2.5 px-3">م</th>
                    <th className="py-2.5 px-3">اسم القطعة والمقطع</th>
                    <th className="py-2.5 px-3">الطول (مم)</th>
                    <th className="py-2.5 px-3">الكمية</th>
                    <th className="py-2.5 px-3">زاوية القص</th>
                    <th className="py-2.5 px-3">النوع</th>
                    <th className="py-2.5 px-3 text-center">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {cuts.map((c, i) => (
                    <tr key={c.id} className="hover:bg-slate-800/30 transition">
                      <td className="py-2.5 px-3 font-mono text-slate-500">{i + 1}</td>
                      <td className="py-2.5 px-3 font-medium text-slate-200">{c.label}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-amber-300">{c.lengthMm} مم</td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          value={c.quantity}
                          onChange={(e) => handleUpdateQuantity(c.id, parseInt(e.target.value) || 1)}
                          className="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-0.5 text-center font-mono text-white"
                          min="1"
                        />
                      </td>
                      <td className="py-2.5 px-3 font-mono text-cyan-300">
                        {c.angleLeftDeg}° / {c.angleRightDeg}°
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">
                        {c.componentType === 'frame' && 'حلق رئيسي'}
                        {c.componentType === 'sash' && 'ضلفة متحركة'}
                        {c.componentType === 'mullion' && 'قاطع T'}
                        {c.componentType === 'bead' && 'باكتة زجاج'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={() => handleRemovePiece(c.id)}
                          className="p-1 text-slate-500 hover:text-red-400 transition"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* 2D Sheet / Wood Board Nesting Optimizer */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">عرض لوح الخشب القياسي (ملم):</label>
              <input
                type="number"
                value={sheetWidthMm}
                onChange={(e) => setSheetWidthMm(parseInt(e.target.value) || 2440)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-amber-300 font-mono font-bold"
              />
              <span className="text-[10px] text-slate-500">القياس المعتاد: 2440 مم (8 أقدام)</span>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">ارتفاع لوح الخشب القياسي (ملم):</label>
              <input
                type="number"
                value={sheetHeightMm}
                onChange={(e) => setSheetHeightMm(parseInt(e.target.value) || 1220)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-amber-300 font-mono font-bold"
              />
              <span className="text-[10px] text-slate-500">القياس المعتاد: 1220 مم (4 أقدام)</span>
            </div>

            <div className="flex flex-col justify-end">
              <span className="text-slate-400">إجمالي الألواح المطلوبة:</span>
              <span className="text-2xl font-black text-amber-400 font-mono">
                {sheetPlans.length} ألواح
              </span>
            </div>
          </div>

          {/* 2D Graphical Sheet Plans */}
          <div className="space-y-6">
            {sheetPlans.map((plan) => (
              <div key={plan.sheetIndex} className="bg-slate-900/80 p-5 rounded-xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-400 text-sm">
                    لوح رقم #{plan.sheetIndex} ({plan.sheetWidthMm} × {plan.sheetHeightMm} مم)
                  </span>
                  <span className="text-slate-400">
                    نسبة الهدر في اللوح: <strong className="text-emerald-400">{plan.wastePercentage}%</strong>
                  </span>
                </div>

                {/* 2D Canvas Representation */}
                <div className="w-full overflow-x-auto p-2 bg-slate-950 rounded-lg border border-slate-800">
                  <svg
                    viewBox={`0 0 ${plan.sheetWidthMm} ${plan.sheetHeightMm}`}
                    className="w-full max-h-96 bg-amber-950/20 border border-amber-900/50 rounded"
                    style={{ minWidth: 600 }}
                  >
                    {/* Sheet Boundary */}
                    <rect
                      x="0"
                      y="0"
                      width={plan.sheetWidthMm}
                      height={plan.sheetHeightMm}
                      fill="#1c1917"
                      stroke="#78350f"
                      strokeWidth="4"
                    />

                    {/* Placed Pieces */}
                    {plan.placements.map((piece) => (
                      <g key={piece.pieceId}>
                        <rect
                          x={piece.x}
                          y={piece.y}
                          width={piece.width}
                          height={piece.height}
                          fill={piece.color}
                          stroke="#0f172a"
                          strokeWidth="3"
                          opacity="0.9"
                        />
                        <text
                          x={piece.x + piece.width / 2}
                          y={piece.y + piece.height / 2}
                          fill="#ffffff"
                          fontSize="35"
                          fontWeight="bold"
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          {piece.label}
                        </text>
                        <text
                          x={piece.x + piece.width / 2}
                          y={piece.y + piece.height / 2 + 40}
                          fill="#f1f5f9"
                          fontSize="25"
                          textAnchor="middle"
                        >
                          {piece.width} × {piece.height} mm
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
