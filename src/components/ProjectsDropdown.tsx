import React, { useState, useRef, useEffect } from 'react';
import { DoorWindowDesign, WorkshopProject } from '../types/cad';
import { 
  ChevronDown, 
  Layers, 
  Plus, 
  Copy, 
  Trash2, 
  Search, 
  Check, 
  Wrench, 
  FolderOpen,
  FolderPlus,
  Sparkles,
  Sliders,
  Cloud
} from 'lucide-react';

interface ProjectsDropdownProps {
  project: WorkshopProject;
  activeDesign: DoorWindowDesign;
  onSelectDesign: (id: string) => void;
  onDeleteDesign: (id: string) => void;
  onDuplicateDesign: () => void;
  onOpenTemplates: () => void;
  onOpenCustomWizard: () => void;
  onOpenProjectsModal: () => void;
  onNewProject: () => void;
  onOpenGoogleDriveSync?: () => void;
}

export const ProjectsDropdown: React.FC<ProjectsDropdownProps> = ({
  project,
  activeDesign,
  onSelectDesign,
  onDeleteDesign,
  onDuplicateDesign,
  onOpenTemplates,
  onOpenCustomWizard,
  onOpenProjectsModal,
  onNewProject,
  onOpenGoogleDriveSync,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setConfirmDeleteId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredDesigns = project.designs.filter(d => 
    d.nameAr.toLowerCase().includes(search.toLowerCase()) ||
    d.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="relative inline-block text-right" ref={dropdownRef}>
      {/* Main Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700/90 border border-slate-700 hover:border-amber-500/60 transition shadow-sm text-xs select-none max-w-full"
      >
        <div className="p-1 rounded bg-amber-500/10 text-amber-400 shrink-0">
          <Layers className="w-3.5 h-3.5" />
        </div>
        <div className="flex flex-col items-start leading-tight min-w-0 shrink">
          <span className="text-[9px] sm:text-[10px] text-slate-400 whitespace-nowrap">عنصر المشروع النشط:</span>
          <span className="font-bold text-white max-w-[100px] xs:max-w-[140px] sm:max-w-[200px] md:max-w-[260px] truncate text-[11px] sm:text-xs">
            {activeDesign.nameAr}
          </span>
        </div>
        <span className="text-[9px] sm:text-[10px] font-mono text-amber-400 bg-slate-900 px-1 sm:px-1.5 py-0.5 rounded border border-slate-800 shrink-0 whitespace-nowrap">
          {Math.round(activeDesign.overallWidthMm / 10)}×{Math.round(activeDesign.overallHeightMm / 10)} سم
        </span>
        <span className="text-[9px] sm:text-[10px] text-slate-400 bg-slate-900/60 px-1 sm:px-1.5 py-0.5 rounded shrink-0">
          ({project.designs.length})
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-amber-400' : ''}`} />
      </button>

      {/* Expanded Modal-Like Window Dropdown (Fixed positioning to prevent clipping by overflow-x containers) */}
      {isOpen && (
        <>
          {/* Backdrop for outside click */}
          <div 
            className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[2px]"
            onClick={() => {
              setIsOpen(false);
              setConfirmDeleteId(null);
            }}
          />
          <div className="fixed top-24 right-2 sm:right-6 w-[360px] sm:w-[520px] max-w-[calc(100vw-1rem)] max-h-[85vh] bg-slate-900/98 backdrop-blur-2xl border border-slate-700/80 rounded-2xl shadow-2xl z-[100] overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-white text-xs">
                عناصر ونماذج المشروع ({project.designs.length})
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* New Project Button (Prominent) */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  onNewProject();
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] transition shadow"
                title="إنشاء مشروع جديد تماماً مع حفظ المشروع السابق تلقائياً في السجل"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>مشروع جديد</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenCustomWizard();
                }}
                className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition shadow"
                title="إنشاء نموذج مخصص بأبعاد وتفاصيل دقيقة"
              >
                <Plus className="w-3 h-3" />
                <span className="hidden sm:inline">نموذج مخصص</span>
              </button>

              <button
                onClick={() => {
                  setIsOpen(false);
                  onOpenTemplates();
                }}
                className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition"
                title="مكتبة النماذج الجاهزة"
              >
                <Sparkles className="w-3 h-3 text-cyan-400" />
                <span className="hidden sm:inline">جاهزة</span>
              </button>
            </div>
          </div>

          {/* Search Box */}
          <div className="p-2.5 border-b border-slate-800/80 bg-slate-900/50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث في عناصر ونماذج المشروع..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-8 pl-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500/60"
              />
            </div>
          </div>

          {/* Grid/List of Designs */}
          <div className="p-2 overflow-y-auto max-h-[360px] space-y-1.5 divide-y divide-slate-800/40">
            {filteredDesigns.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs">
                لا توجد عناصر مطابقة لاسم البحث
              </div>
            ) : (
              filteredDesigns.map((d, index) => {
                const isActive = d.id === activeDesign.id;
                const widthCm = Math.round(d.overallWidthMm / 10);
                const heightCm = Math.round(d.overallHeightMm / 10);

                return (
                  <div
                    key={d.id}
                    onClick={() => {
                      onSelectDesign(d.id);
                      setIsOpen(false);
                    }}
                    className={`group pt-1.5 flex items-center justify-between p-2 rounded-xl cursor-pointer transition ${
                      isActive 
                        ? 'bg-amber-500/15 border border-amber-500/40 text-white' 
                        : 'hover:bg-slate-800/60 text-slate-300 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                        isActive ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {index + 1}
                      </div>

                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs truncate text-white group-hover:text-amber-400">
                            {d.nameAr}
                          </span>
                          {isActive && (
                            <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded text-[9px] font-bold">
                              الحالي
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                          <span>{widthCm} × {heightCm} سم</span>
                          <span>({d.overallWidthMm} × {d.overallHeightMm} مم)</span>
                          <span>•</span>
                          <span className="text-cyan-400">{d.category === 'door' ? 'باب' : d.category === 'window' ? 'شباك' : 'واجهة'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Actions on Item */}
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {isActive && (
                        <Check className="w-4 h-4 text-amber-400 mr-1" />
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onSelectDesign(d.id);
                          onDuplicateDesign();
                        }}
                        title="تكرار هذا النموذج بنفس الأبعاد"
                        className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      {project.designs.length > 1 && (
                        <>
                          {confirmDeleteId === d.id ? (
                            <div className="flex items-center gap-1 bg-red-950/80 border border-red-800 rounded px-1.5 py-0.5 text-[10px]">
                              <span className="text-red-300 font-bold">حذف؟</span>
                              <button
                                onClick={() => {
                                  onDeleteDesign(d.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-1 py-0.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded"
                              >
                                نعم
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1 py-0.5 bg-slate-800 text-slate-300 rounded"
                              >
                                لا
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(d.id)}
                              title="حذف هذا النموذج من المشروع"
                              className="p-1.5 rounded hover:bg-red-900/40 text-slate-500 hover:text-red-400 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer with Project Vault Link & Google Drive Sync */}
          <div className="p-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs gap-2">
            <span className="text-slate-400 text-[11px] truncate max-w-[150px]">
              المشروع: <strong className="text-slate-200">{project.projectName}</strong>
            </span>

            <div className="flex items-center gap-2">
              {onOpenGoogleDriveSync && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenGoogleDriveSync();
                  }}
                  className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-bold text-[11px] transition bg-cyan-950/40 px-2 py-1 rounded border border-cyan-800/60"
                  title="مزامنة فورية وسحابية مع Google Drive"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>سحابة Drive</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenProjectsModal();
                }}
                className="flex items-center gap-1 text-amber-400 hover:text-amber-300 font-bold text-[11px] transition bg-slate-900 px-2 py-1 rounded border border-slate-800"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>إدارة المشاريع</span>
              </button>
            </div>
          </div>
        </div>
      </>
    )}
  </div>
  );
};
