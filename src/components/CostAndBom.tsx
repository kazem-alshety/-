import React, { useState } from 'react';
import { CostingSummary, DoorWindowDesign, WorkshopProject } from '../types/cad';
import { calculateCosting } from '../utils/costCalculator';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { 
  Calculator, 
  DollarSign, 
  Printer, 
  Settings2, 
  ShieldCheck, 
  Package, 
  TrendingUp,
  FileText
} from 'lucide-react';

interface CostAndBomProps {
  design: DoorWindowDesign;
  costSettings: WorkshopProject['costSettings'];
  onUpdateCostSettings: (updated: WorkshopProject['costSettings']) => void;
  currency?: string;
  onOpenPrintSheet?: () => void;
}

export const CostAndBom: React.FC<CostAndBomProps> = ({
  design,
  costSettings,
  onUpdateCostSettings,
  currency = 'ر.س',
  onOpenPrintSheet,
}) => {
  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const costing: CostingSummary = calculateCosting(design, costSettings);

  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-y-auto p-3 sm:p-4 space-y-6 pb-28 min-h-0">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/90 p-4 rounded-xl border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              حساب التكاليف وجدول الكميات (BOM & Cost Estimation)
            </h2>
            <p className="text-xs text-slate-400">
              حساب دقيق لوزن الألمنيوم ومساحات الزجاج والأخشاب والإكسسوارات والمصنعيات وعرض السعر
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${showSettings ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'}`}
          >
            <Settings2 className="w-4 h-4" />
            <span>تعديل أسعار المواد والمصنعيات</span>
          </button>

          {onOpenPrintSheet && (
            <button
              onClick={onOpenPrintSheet}
              className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-lg text-xs font-bold transition shadow-lg shadow-amber-500/20"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة أمر تصنيع وعرض سعر</span>
            </button>
          )}
        </div>
      </div>

      {/* Pricing Rates Configuration Modal / Accordion */}
      {showSettings && (
        <div className="bg-slate-900 p-5 rounded-xl border border-amber-500/30 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="font-bold text-amber-400 text-sm flex items-center gap-2">
              <Settings2 className="w-4 h-4" />
              <span>إعدادات أسعار السوق لورشة العمل</span>
            </h3>
            <span className="text-xs text-slate-400">تحديث فوري لجميع العمليات الحسابية</span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">سعر كيلو الألمنيوم ({currency}/كغ):</label>
              <input
                type="number"
                value={costSettings.aluminumPricePerKg}
                onChange={(e) => onUpdateCostSettings({ ...costSettings, aluminumPricePerKg: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                step="0.5"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">سعر متر الزجاج المربع ({currency}/م²):</label>
              <input
                type="number"
                value={costSettings.glassPricePerSqM}
                onChange={(e) => onUpdateCostSettings({ ...costSettings, glassPricePerSqM: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                step="5"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">سعر متر الخشب المربع ({currency}/م²):</label>
              <input
                type="number"
                value={costSettings.woodPricePerSqM}
                onChange={(e) => onUpdateCostSettings({ ...costSettings, woodPricePerSqM: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                step="5"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">سعر متر الكوتشوك/الجلد ({currency}/م):</label>
              <input
                type="number"
                value={costSettings.gasketPricePerMeter}
                onChange={(e) => onUpdateCostSettings({ ...costSettings, gasketPricePerMeter: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                step="0.5"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">سعر ساعة الفني/المصنعية ({currency}/ساعة):</label>
              <input
                type="number"
                value={costSettings.laborHourRate}
                onChange={(e) => onUpdateCostSettings({ ...costSettings, laborHourRate: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                step="5"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">نسبة هامش الربح (%):</label>
              <input
                type="number"
                value={costSettings.profitMarginPercent}
                onChange={(e) => onUpdateCostSettings({ ...costSettings, profitMarginPercent: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                step="1"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">نسبة الضريبة القيمة المضافة (%):</label>
              <input
                type="number"
                value={costSettings.taxPercent}
                onChange={(e) => onUpdateCostSettings({ ...costSettings, taxPercent: parseFloat(e.target.value) || 0 })}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                step="1"
              />
            </div>
          </div>
        </div>
      )}

      {/* Main KPI Totals Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-xl border border-slate-800">
          <span className="text-xs text-slate-400">وزن الألمنيوم الصافي</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-amber-400 font-mono">
              {costing.aluminumWeightKg}
            </span>
            <span className="text-xs text-slate-500">كغ</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            التكلفة: {costing.aluminumCost} {currency}
          </p>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-xl border border-slate-800">
          <span className="text-xs text-slate-400">مساحة الزجاج / الألواح</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-cyan-400 font-mono">
              {(costing.glassAreaSqM + costing.woodAreaSqM).toFixed(2)}
            </span>
            <span className="text-xs text-slate-500">م²</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            التكلفة: {(costing.glassCost + costing.woodCost).toFixed(2)} {currency}
          </p>
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-4 rounded-xl border border-slate-800">
          <span className="text-xs text-slate-400">إكسسوارات ومصنعيات</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-black text-purple-400 font-mono">
              {(costing.hardwareCost + costing.fabricationLaborCost).toFixed(2)}
            </span>
            <span className="text-xs text-slate-500">{currency}</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            شامل الكوالين، المقابض والمفصلات
          </p>
        </div>

        <div className="bg-gradient-to-br from-amber-950/40 to-slate-900 p-4 rounded-xl border border-amber-500/40">
          <span className="text-xs text-amber-300 font-semibold">إجمالي عرض السعر للعميل</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-3xl font-black text-amber-400 font-mono">
              {costing.grandTotal.toLocaleString()}
            </span>
            <span className="text-xs font-bold text-amber-300">{currency}</span>
          </div>
          <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>صافي الربح: {costing.profitAmount} {currency}</span>
          </p>
        </div>
      </div>

      {/* Bill of Materials Table */}
      <div className="bg-slate-900/80 p-5 rounded-xl border border-slate-800 space-y-4">
        <h3 className="font-bold text-white flex items-center gap-2">
          <Package className="w-4 h-4 text-emerald-400" />
          <span>جدول حصر الكميات والتكاليف التفصيلي (Bill of Materials)</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/50">
                <th className="py-2.5 px-3">البند</th>
                <th className="py-2.5 px-3">الوصف والمواصفات</th>
                <th className="py-2.5 px-3">الكمية</th>
                <th className="py-2.5 px-3">الوحدة</th>
                <th className="py-2.5 px-3">سعر الوحدة</th>
                <th className="py-2.5 px-3 text-left">الإجمالي ({currency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {/* Profile Bar Weight / Meters */}
              <tr className="hover:bg-slate-800/20">
                <td className="py-2.5 px-3 font-sans font-medium text-white">مقاطع الألمنيوم/الخشب</td>
                <td className="py-2.5 px-3 font-sans text-slate-300">{spec.nameAr} ({spec.series})</td>
                <td className="py-2.5 px-3 text-amber-300 font-bold">{costing.aluminumWeightKg > 0 ? costing.aluminumWeightKg : 1}</td>
                <td className="py-2.5 px-3 font-sans text-slate-400">{costing.aluminumWeightKg > 0 ? 'كغ' : 'متر'}</td>
                <td className="py-2.5 px-3 text-slate-300">{costSettings.aluminumPricePerKg}</td>
                <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{costing.aluminumCost}</td>
              </tr>

              {/* Glass */}
              {costing.glassAreaSqM > 0 && (
                <tr className="hover:bg-slate-800/20">
                  <td className="py-2.5 px-3 font-sans font-medium text-white">مسطحات الزجاج</td>
                  <td className="py-2.5 px-3 font-sans text-slate-300">زجاج عازل حسب التوزيع</td>
                  <td className="py-2.5 px-3 text-amber-300 font-bold">{costing.glassAreaSqM}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-400">م²</td>
                  <td className="py-2.5 px-3 text-slate-300">{costSettings.glassPricePerSqM}</td>
                  <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{costing.glassCost}</td>
                </tr>
              )}

              {/* Wood Panels */}
              {costing.woodAreaSqM > 0 && (
                <tr className="hover:bg-slate-800/20">
                  <td className="py-2.5 px-3 font-sans font-medium text-white">الألواح الخشبية</td>
                  <td className="py-2.5 px-3 font-sans text-slate-300">حشوات وألواح خشب صلبة / ديكور</td>
                  <td className="py-2.5 px-3 text-amber-300 font-bold">{costing.woodAreaSqM}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-400">م²</td>
                  <td className="py-2.5 px-3 text-slate-300">{costSettings.woodPricePerSqM}</td>
                  <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{costing.woodCost}</td>
                </tr>
              )}

              {/* Gaskets */}
              <tr className="hover:bg-slate-800/20">
                <td className="py-2.5 px-3 font-sans font-medium text-white">كوتشوك وفرشاة عازلة</td>
                <td className="py-2.5 px-3 font-sans text-slate-300">جلد مانع تسرب EPDM + فرشاة موهير أتربة</td>
                <td className="py-2.5 px-3 text-amber-300 font-bold">{costing.gasketMeters}</td>
                <td className="py-2.5 px-3 font-sans text-slate-400">متر</td>
                <td className="py-2.5 px-3 text-slate-300">{costSettings.gasketPricePerMeter}</td>
                <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{costing.gasketCost}</td>
              </tr>

              {/* Hardware items */}
              {design.hardware.map((hw) => (
                <tr key={hw.id} className="hover:bg-slate-800/20">
                  <td className="py-2.5 px-3 font-sans font-medium text-white">{hw.nameAr}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-300">{hw.name}</td>
                  <td className="py-2.5 px-3 text-amber-300 font-bold">{hw.quantity}</td>
                  <td className="py-2.5 px-3 font-sans text-slate-400">{hw.unit}</td>
                  <td className="py-2.5 px-3 text-slate-300">{hw.unitPrice}</td>
                  <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{(hw.quantity * hw.unitPrice).toFixed(2)}</td>
                </tr>
              ))}

              {/* Fabrication Labor */}
              <tr className="hover:bg-slate-800/20">
                <td className="py-2.5 px-3 font-sans font-medium text-white">أجور التصنيع والقص والتجميع</td>
                <td className="py-2.5 px-3 font-sans text-slate-300">أجور فنيي ورشة الألمنيوم والخشب</td>
                <td className="py-2.5 px-3 text-amber-300 font-bold">1</td>
                <td className="py-2.5 px-3 font-sans text-slate-400">عملية</td>
                <td className="py-2.5 px-3 text-slate-300">{costing.fabricationLaborCost}</td>
                <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{costing.fabricationLaborCost}</td>
              </tr>

              {/* Installation */}
              <tr className="hover:bg-slate-800/20">
                <td className="py-2.5 px-3 font-sans font-medium text-white">التركيب الميداني في الموقع</td>
                <td className="py-2.5 px-3 font-sans text-slate-300">فوم عازل + تثبيت فشر وبراغي + سيليكون إنشائي</td>
                <td className="py-2.5 px-3 text-amber-300 font-bold">1</td>
                <td className="py-2.5 px-3 font-sans text-slate-400">موقع</td>
                <td className="py-2.5 px-3 text-slate-300">{costing.installationCost}</td>
                <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{costing.installationCost}</td>
              </tr>

              {/* Overhead */}
              <tr className="hover:bg-slate-800/20">
                <td className="py-2.5 px-3 font-sans font-medium text-white">مصاريف تشغيلية واستهلاكات (8%)</td>
                <td className="py-2.5 px-3 font-sans text-slate-300">كهرباء، شفرات مناشير، زوايا تجميع، نقل</td>
                <td className="py-2.5 px-3 text-amber-300 font-bold">1</td>
                <td className="py-2.5 px-3 font-sans text-slate-400">ورشة</td>
                <td className="py-2.5 px-3 text-slate-300">{costing.overheadCost}</td>
                <td className="py-2.5 px-3 text-left font-bold text-emerald-400">{costing.overheadCost}</td>
              </tr>
            </tbody>

            {/* Financial Summary Footer */}
            <tfoot className="border-t-2 border-slate-700 bg-slate-950 font-mono text-xs">
              <tr>
                <td colSpan={5} className="py-2.5 px-3 font-sans font-bold text-slate-300">
                  إجمالي التكلفة المباشرة (Subtotal):
                </td>
                <td className="py-2.5 px-3 text-left font-bold text-white">
                  {costing.subtotal.toLocaleString()} {currency}
                </td>
              </tr>
              <tr>
                <td colSpan={5} className="py-2 px-3 font-sans text-slate-400">
                  هامش ربح الورشة ({costing.profitMarginPercent}%):
                </td>
                <td className="py-2 px-3 text-left font-bold text-emerald-400">
                  +{costing.profitAmount.toLocaleString()} {currency}
                </td>
              </tr>
              {costing.taxPercent > 0 && (
                <tr>
                  <td colSpan={5} className="py-2 px-3 font-sans text-slate-400">
                    ضريبة القيمة المضافة ({costing.taxPercent}%):
                  </td>
                  <td className="py-2 px-3 text-left font-bold text-amber-400">
                    +{costing.taxAmount.toLocaleString()} {currency}
                  </td>
                </tr>
              )}
              <tr className="bg-amber-950/20 border-t border-amber-500/30">
                <td colSpan={5} className="py-3 px-3 font-sans font-black text-sm text-amber-400">
                  المبلغ الإجمالي النهائي لعرض السعر (Grand Total):
                </td>
                <td className="py-3 px-3 text-left font-black text-base text-amber-400">
                  {costing.grandTotal.toLocaleString()} {currency}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
