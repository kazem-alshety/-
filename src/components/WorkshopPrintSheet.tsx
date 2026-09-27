import React from 'react';
import { DoorWindowDesign, WorkshopProject } from '../types/cad';
import { extractCutsFromDesign } from '../utils/optimizer';
import { calculateCosting } from '../utils/costCalculator';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { Printer, X, CheckSquare, Factory, Calendar, User, Phone, FileCheck, Image as ImageIcon, FileText, Download } from 'lucide-react';
import { exportElementAsImage, exportDiagramAsPdf } from '../utils/exportDiagram';

interface WorkshopPrintSheetProps {
  design: DoorWindowDesign;
  project: WorkshopProject;
  onClose: () => void;
}

export const WorkshopPrintSheet: React.FC<WorkshopPrintSheetProps> = ({
  design,
  project,
  onClose,
}) => {
  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const cuts = extractCutsFromDesign(design);
  const costing = calculateCosting(design, project.costSettings);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      {/* Container */}
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Header Controls (Hidden during print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950 print:hidden">
          <div className="flex items-center gap-2">
            <Factory className="w-5 h-5 text-amber-400" />
            <span className="font-bold text-white text-base">
              معاينة أمر التشغيل والطباعة للورشة (Work Order & Quotation)
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Direct PDF Export */}
            <button
              onClick={() => exportDiagramAsPdf('cad_main_svg', design, project)}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold rounded-lg transition border border-slate-700 text-xs shadow"
              title="تصدير أمر التشغيل ومخطط الأجزاء بصيغة PDF هندسي"
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>حفظ كملف PDF</span>
            </button>

            {/* Direct Image Export */}
            <button
              onClick={() => exportElementAsImage('cad_main_svg', `${design.nameAr}_مخطط_الأجزاء`)}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold rounded-lg transition border border-slate-700 text-xs shadow"
              title="حفظ مخطط الأجزاء كصورة عالية الدقة PNG"
            >
              <ImageIcon className="w-4 h-4 text-cyan-400" />
              <span>حفظ كصورة (PNG)</span>
            </button>

            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg transition shadow text-xs"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة مستند الورشة</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body (Clean white background for real print) */}
        <div className="p-8 overflow-y-auto bg-white text-slate-900 font-sans print:p-0 print:m-0 print:w-full print:text-black">
          {/* Document Header */}
          <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black tracking-tight text-slate-900">
                  ورشة الألمنيوم والأخشاب الاحترافية
                </span>
              </div>
              <p className="text-xs text-slate-600 font-medium mt-1">
                قسم التصميم الهندسي وتفصيل مقاطع الألمنيوم والخشب والزجاج المعماري
              </p>
            </div>

            <div className="text-left font-mono text-xs space-y-1">
              <div className="font-bold text-sm text-slate-900">
                أمر تشغيل رقم: <span className="text-amber-700">#WO-{Date.now().toString().slice(-6)}</span>
              </div>
              <div className="text-slate-600 flex items-center justify-end gap-1">
                <span>التاريخ: {new Date().toLocaleDateString('ar-EG')}</span>
                <Calendar className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Project & Client Information Banner */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-3 bg-slate-100 rounded-lg text-xs mb-6 border border-slate-200">
            <div>
              <span className="text-slate-500 block">اسم المشروع:</span>
              <strong className="text-slate-900 font-bold">{project.projectName || 'مشروع تصنيع أبواب وشبابيك'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">اسم العميل:</span>
              <strong className="text-slate-900 font-bold">{project.customerName || 'عميل نقدي'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">نظام المقاطع المعتمد:</span>
              <strong className="text-slate-900 font-bold">{spec.nameAr}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">المقاس الكلي (عرض × ارتفاع):</span>
              <strong className="text-slate-900 font-mono font-bold">{design.overallWidthMm} × {design.overallHeightMm} مم</strong>
            </div>
          </div>

          {/* Section 1: Aluminum Profile Cutting Order for Saw Operator */}
          <div className="mb-6 space-y-2">
            <h4 className="font-black text-sm text-slate-900 border-b border-slate-300 pb-1.5 flex items-center justify-between">
              <span>1. قائمة أوامر قص مقاطع الألمنيوم / الخشب (لعامل المنشار)</span>
              <span className="text-xs font-normal text-slate-600">سماكة النصل 4مم • بار 6000مم</span>
            </h4>

            <table className="w-full text-right text-xs border border-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-200 text-slate-800 font-bold">
                  <th className="p-2 border border-slate-300 w-10 text-center">م</th>
                  <th className="p-2 border border-slate-300">اسم المقطع وتفصيله</th>
                  <th className="p-2 border border-slate-300 text-center">الطول الدقيق (مم)</th>
                  <th className="p-2 border border-slate-300 text-center">الكمية</th>
                  <th className="p-2 border border-slate-300 text-center">زوايا القص</th>
                  <th className="p-2 border border-slate-300 text-center w-20">تم القص</th>
                </tr>
              </thead>
              <tbody>
                {cuts.map((c, i) => (
                  <tr key={c.id} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                    <td className="p-2 border border-slate-300 text-center font-mono">{i + 1}</td>
                    <td className="p-2 border border-slate-300 font-semibold">{c.label}</td>
                    <td className="p-2 border border-slate-300 text-center font-mono font-bold text-amber-900">{c.lengthMm} مم</td>
                    <td className="p-2 border border-slate-300 text-center font-mono font-bold">{c.quantity}</td>
                    <td className="p-2 border border-slate-300 text-center font-mono font-bold text-slate-700">
                      {c.angleLeftDeg}° / {c.angleRightDeg}°
                    </td>
                    <td className="p-2 border border-slate-300 text-center">
                      <div className="w-4 h-4 border border-slate-400 mx-auto rounded-sm" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Section 2: Glass & Infill Panels Specification */}
          <div className="mb-6 space-y-2">
            <h4 className="font-black text-sm text-slate-900 border-b border-slate-300 pb-1.5">
              2. جدول مقاسات ومواصفات الزجاج والحشوات الخشبية (لمصنع الزجاج / ماكينة الـ CNC)
            </h4>

            <table className="w-full text-right text-xs border border-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-200 text-slate-800 font-bold">
                  <th className="p-2 border border-slate-300 w-10 text-center">م</th>
                  <th className="p-2 border border-slate-300">موقع اللوح</th>
                  <th className="p-2 border border-slate-300 text-center">العرض الدقيق</th>
                  <th className="p-2 border border-slate-300 text-center">الارتفاع الدقيق</th>
                  <th className="p-2 border border-slate-300">نوع الزجاج / الحشوة</th>
                  <th className="p-2 border border-slate-300 text-center">المساحة (م²)</th>
                </tr>
              </thead>
              <tbody>
                {design.sashes.map((s, idx) => {
                  const bayW = Math.round((design.overallWidthMm - 2 * spec.frameWidth) * s.widthRatio - (s.type === 'fixed' ? 10 : 2 * spec.sashWidth));
                  const bayH = Math.round((design.overallHeightMm - 2 * spec.frameWidth) * s.heightRatio - (s.type === 'fixed' ? 10 : 2 * spec.sashWidth));
                  const area = ((bayW * bayH) / 1_000_000).toFixed(2);
                  return (
                    <tr key={s.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                      <td className="p-2 border border-slate-300 text-center font-mono">{idx + 1}</td>
                      <td className="p-2 border border-slate-300 font-semibold">{s.type === 'fixed' ? 'لوح ثابت' : `ضلفة متحركة #${idx + 1}`}</td>
                      <td className="p-2 border border-slate-300 text-center font-mono font-bold">{bayW} مم</td>
                      <td className="p-2 border border-slate-300 text-center font-mono font-bold">{bayH} مم</td>
                      <td className="p-2 border border-slate-300">
                        {s.glassType === 'clear_double' && 'زجاج دبل عازل 24 ملم (6+12+6)'}
                        {s.glassType === 'clear_single' && 'زجاج مفرد شفاف 6 ملم سيكوريت'}
                        {s.glassType === 'frosted_privacy' && 'زجاج مثلج / رملي خصوصية 6 ملم'}
                        {s.glassType === 'tinted_reflective_blue' && 'زجاج دبل عاكس أزرق 24 ملم'}
                        {s.glassType === 'wood_panel_solid' && 'لوح حشوة خشب صلب مضغوط'}
                        {s.glassType === 'wood_slats' && 'شرائح خشب ديكوري CNC'}
                      </td>
                      <td className="p-2 border border-slate-300 text-center font-mono">{area} م²</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Section 3: Hardware & Accessories Packing Checklist */}
          <div className="mb-6 space-y-2">
            <h4 className="font-black text-sm text-slate-900 border-b border-slate-300 pb-1.5">
              3. قائمة فحص وتجهيز الإكسسوارات والكوالين (Checklist)
            </h4>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {design.hardware.map((hw) => (
                <div key={hw.id} className="flex items-center gap-2 p-2 border border-slate-300 rounded text-xs bg-slate-50">
                  <div className="w-4 h-4 border border-slate-500 rounded-sm flex-shrink-0" />
                  <div>
                    <strong className="text-slate-900">{hw.nameAr}</strong>
                    <span className="text-slate-600 block font-mono">العدد: {hw.quantity} {hw.unit}</span>
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-2 p-2 border border-slate-300 rounded text-xs bg-slate-50">
                <div className="w-4 h-4 border border-slate-500 rounded-sm flex-shrink-0" />
                <div>
                  <strong className="text-slate-900">جلد مانع تسرب وكوتشوك</strong>
                  <span className="text-slate-600 block font-mono">{costing.gasketMeters} متر طولي</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Quotation & Cost Summary for Customer */}
          <div className="p-4 bg-slate-50 border-2 border-slate-300 rounded-lg text-xs space-y-2">
            <div className="flex justify-between items-center border-b border-slate-300 pb-2">
              <span className="font-bold text-sm text-slate-900">ملخص عرض السعر المعتمد</span>
              <span className="text-slate-600">شامل المواد والمصنعية والتثبيت</span>
            </div>

            <div className="flex justify-between font-mono text-slate-700">
              <span>إجمالي قيمة التكلفة التقديرية:</span>
              <span>{costing.subtotal.toLocaleString()} {project.currency}</span>
            </div>
            <div className="flex justify-between font-mono text-slate-700">
              <span>هامش الربح والضمان ({costing.profitMarginPercent}%):</span>
              <span>+{costing.profitAmount.toLocaleString()} {project.currency}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-300 text-sm font-black text-slate-900">
              <span>الإجمالي النهائي المستحق:</span>
              <span className="text-base text-amber-700 font-mono font-bold">
                {costing.grandTotal.toLocaleString()} {project.currency}
              </span>
            </div>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 pt-8 mt-6 border-t border-slate-300 text-xs text-center">
            <div>
              <p className="font-bold text-slate-900 mb-8">توقيع مسؤول الورشة والإنتاج</p>
              <div className="w-40 border-b border-slate-400 mx-auto" />
            </div>
            <div>
              <p className="font-bold text-slate-900 mb-8">توقيع وموافقة العميل</p>
              <div className="w-40 border-b border-slate-400 mx-auto" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
