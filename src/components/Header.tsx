import React from 'react';
import { 
  DraftingCompass, 
  Box, 
  Scissors, 
  Calculator, 
  Sparkles, 
  Download, 
  Printer, 
  FolderOpen,
  Layers,
  ChevronDown,
  Hammer,
  Cloud
} from 'lucide-react';
import { WorkshopProject, DoorWindowDesign } from '../types/cad';
import { downloadDXFFile } from '../utils/dxfExporter';

interface HeaderProps {
  activeTab: '2d' | '3d' | 'optimizer' | 'costing';
  onChangeTab: (tab: '2d' | '3d' | 'optimizer' | 'costing') => void;
  project: WorkshopProject;
  activeDesign: DoorWindowDesign;
  onOpenTemplates: () => void;
  onOpenProjects: () => void;
  onOpenPrintSheet: () => void;
  onOpenGoogleDrive?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onChangeTab,
  project,
  activeDesign,
  onOpenTemplates,
  onOpenProjects,
  onOpenPrintSheet,
  onOpenGoogleDrive,
}) => {
  const handleExportDXF = () => {
    downloadDXFFile(activeDesign);
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 px-3 py-2 flex items-center justify-between gap-2 shrink-0 select-none overflow-x-auto min-w-0">
      {/* Brand & Project Info */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/20 shrink-0">
          <Hammer className="w-4 h-4 fill-slate-950" />
        </div>
        <div className="hidden sm:block">
          <div className="flex items-center gap-1.5">
            <span className="font-black text-xs tracking-wide text-white whitespace-nowrap">AluWood CAD Pro</span>
            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 whitespace-nowrap">
              Adeko
            </span>
          </div>
          <div className="text-[10px] text-slate-400 flex items-center gap-1.5">
            <span className="text-amber-400 font-semibold truncate max-w-[100px]">{project.projectName}</span>
            <span>•</span>
            <span className="text-slate-300 truncate max-w-[110px]">{activeDesign.nameAr}</span>
          </div>
        </div>
      </div>

      {/* Main Mode Navigation Tabs */}
      <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-bold shrink-0">
        <button
          onClick={() => onChangeTab('2d')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${activeTab === '2d' ? 'bg-amber-500 text-slate-950 shadow-md font-bold' : 'text-slate-400 hover:text-white'}`}
          title="مخطط وتفصيل ثنائي الأبعاد 2D"
        >
          <DraftingCompass className="w-3.5 h-3.5" />
          <span>مخطط 2D</span>
        </button>

        <button
          onClick={() => onChangeTab('3d')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${activeTab === '3d' ? 'bg-amber-500 text-slate-950 shadow-md font-bold' : 'text-slate-400 hover:text-white'}`}
          title="محاكي واقعي ثلاثي الأبعاد 3D"
        >
          <Box className="w-3.5 h-3.5 text-cyan-400" />
          <span>محاكي 3D</span>
        </button>

        <button
          onClick={() => onChangeTab('optimizer')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${activeTab === 'optimizer' ? 'bg-amber-500 text-slate-950 shadow-md font-bold' : 'text-slate-400 hover:text-white'}`}
          title="حساب القص وتقليل الهدر لمقاطع الألمنيوم والألواح"
        >
          <Scissors className="w-3.5 h-3.5 text-emerald-400" />
          <span>مخطط القص<span className="hidden sm:inline"> والهدر</span></span>
        </button>

        <button
          onClick={() => onChangeTab('costing')}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${activeTab === 'costing' ? 'bg-amber-500 text-slate-950 shadow-md font-bold' : 'text-slate-400 hover:text-white'}`}
          title="جدول حصر الكميات والتكاليف وعرض السعر"
        >
          <Calculator className="w-3.5 h-3.5 text-purple-400" />
          <span>التكاليف<span className="hidden sm:inline"> والأسعار</span></span>
        </button>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-1.5 text-xs shrink-0">
        {/* Templates Library */}
        <button
          onClick={onOpenTemplates}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 font-semibold border border-slate-700 transition whitespace-nowrap"
          title="مكتبة النماذج الجاهزة للأبواب والشبابيك"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden md:inline">نماذج جاهزة</span>
        </button>

        {/* DXF AutoCAD Export */}
        <button
          onClick={handleExportDXF}
          title="تصدير ملف أوتوكاد DXF للماكينات ومناشير الـ CNC"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 font-bold transition whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">تصدير DXF</span>
          <span className="lg:hidden">DXF</span>
        </button>

        {/* Print / Work Order Sheet */}
        <button
          onClick={onOpenPrintSheet}
          title="عرض وطباعة أمر تصنيع الورشة A4 وعرض السعر"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" />
          <span className="hidden md:inline">أمر التصنيع</span>
        </button>

        {/* Google Drive Cloud Sync */}
        {onOpenGoogleDrive && (
          <button
            onClick={onOpenGoogleDrive}
            title="سحابة Google Drive والمزامنة الفورية وحفظ المشاريع"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-700/80 text-cyan-300 font-bold transition whitespace-nowrap shadow-sm"
          >
            <Cloud className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">سحابة Drive</span>
          </button>
        )}

        {/* Projects Vault */}
        <button
          onClick={onOpenProjects}
          title="حفظ واسترجاع مشاريع الورشة"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition shadow whitespace-nowrap"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>المشاريع</span>
        </button>
      </div>
    </header>
  );
};
