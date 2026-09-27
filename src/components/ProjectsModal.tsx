import React, { useState } from 'react';
import { WorkshopProject } from '../types/cad';
import { 
  FolderOpen, 
  FolderPlus,
  Save, 
  Download, 
  Upload, 
  Trash2, 
  Plus, 
  X, 
  Check, 
  Calendar,
  Layers,
  Cloud
} from 'lucide-react';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: WorkshopProject;
  savedProjects: WorkshopProject[];
  onSaveCurrentProject: (updatedProject: WorkshopProject) => void;
  onLoadProject: (project: WorkshopProject) => void;
  onDeleteProject: (projectId: string) => void;
  onImportProject: (imported: WorkshopProject) => void;
  onNewProject?: () => void;
  onOpenGoogleDriveSync?: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  isOpen,
  onClose,
  currentProject,
  savedProjects,
  onSaveCurrentProject,
  onLoadProject,
  onDeleteProject,
  onImportProject,
  onNewProject,
  onOpenGoogleDriveSync,
}) => {
  const [projectName, setProjectName] = useState(currentProject.projectName);
  const [customerName, setCustomerName] = useState(currentProject.customerName);
  const [customerPhone, setCustomerPhone] = useState(currentProject.customerPhone || '');
  const [currency, setCurrency] = useState(currentProject.currency || 'ر.س');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = () => {
    const updated: WorkshopProject = {
      ...currentProject,
      projectName: projectName.trim() || 'مشروع جديد',
      customerName: customerName.trim() || 'عميل',
      customerPhone,
      currency,
    };
    onSaveCurrentProject(updated);
  };

  // Export JSON file
  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(currentProject, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${currentProject.projectName.replace(/\s+/g, '_')}_Backup.aluwood`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON file
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.designs && parsed.designs.length > 0) {
          onImportProject(parsed);
          alert('تم استيراد المشروع بنجاح!');
        } else {
          alert('الملف لا يحتوي على صيغة مشروع صحيحة.');
        }
      } catch (err) {
        alert('خطأ في قراءة ملف المشروع.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">
                إدارة وحفظ مشاريع الورشة (Projects Vault)
              </h3>
              <p className="text-xs text-slate-400">
                حفظ المشاريع محلياً، تصدير ملفات النسخ الاحتياطي واسترجاعها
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
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Current Project Details & Save */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="font-bold text-xs text-amber-400 block">بيانات المشروع الحالي المفتوح:</span>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">اسم المشروع:</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  placeholder="مثلاً: فيلا الرياض - حي النرجس"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">اسم العميل:</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                  placeholder="اسم العميل أو المقاول"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">رقم هاتف العميل:</label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
                  placeholder="05xxxxxxx"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">عملة الورشة:</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-white"
                >
                  <option value="ر.س">ريال سعودي (SAR)</option>
                  <option value="د.إ">درهم إماراتي (AED)</option>
                  <option value="د.ك">دينار كويتي (KWD)</option>
                  <option value="ج.م">جنيه مصري (EGP)</option>
                  <option value="د.أ">دينار أردني (JOD)</option>
                  <option value="$">دولار أمريكي (USD)</option>
                  <option value="€">يورو (EUR)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleSave}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs transition"
              >
                <Save className="w-4 h-4" />
                <span>حفظ التعديلات في الذاكرة</span>
              </button>

              {onNewProject && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNewProject();
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition shadow"
                  title="أرشفة وحفظ المشروع الحالي وبدء مشروع ورشة جديد"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>بدء مشروع جديد</span>
                </button>
              )}

              {onOpenGoogleDriveSync && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenGoogleDriveSync();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-700/80 text-cyan-300 font-bold rounded-lg text-xs transition"
                  title="مزامنة فورية وسحابية مع Google Drive"
                >
                  <Cloud className="w-4 h-4 text-cyan-400" />
                  <span>سحابة Google Drive</span>
                </button>
              )}

              <button
                onClick={handleExportJSON}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs transition"
              >
                <Download className="w-4 h-4 text-emerald-400" />
                <span>تصدير ملف مشروع (.aluwood)</span>
              </button>

              <label className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs cursor-pointer transition">
                <Upload className="w-4 h-4 text-cyan-400" />
                <span>استيراد ملف مشروع</span>
                <input
                  type="file"
                  accept=".aluwood,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Saved Projects List */}
          <div className="space-y-3">
            <span className="font-bold text-xs text-slate-300 block">
              المشاريع المحفوظة في ورشتك ({savedProjects.length}):
            </span>

            {savedProjects.length === 0 ? (
              <div className="text-center py-8 text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-dashed border-slate-800">
                لا توجد مشاريع سابقة محفوظة. اضغط على "حفظ التعديلات في الذاكرة" لحفظ المشروع الحالي.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {savedProjects.map((proj) => (
                  <div
                    key={proj.id}
                    className={`flex items-center justify-between p-3 rounded-xl border text-xs transition ${proj.id === currentProject.id ? 'bg-amber-500/10 border-amber-500/50' : 'bg-slate-950 border-slate-800 hover:border-slate-700'}`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <strong className="text-white text-sm">{proj.projectName}</strong>
                        {proj.id === currentProject.id && (
                          <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-bold text-[10px]">
                            نشط حالياً
                          </span>
                        )}
                      </div>
                      <div className="text-slate-400 flex items-center gap-3 mt-1 text-[11px]">
                        <span>العميل: {proj.customerName}</span>
                        <span>•</span>
                        <span>{proj.designs.length} تصاميم</span>
                        <span>•</span>
                        <span>العملة: {proj.currency}</span>
                      </div>
                    </div>

                      <div className="flex items-center gap-2">
                        {proj.id !== currentProject.id && (
                          <button
                            onClick={() => {
                              onLoadProject(proj);
                              onClose();
                            }}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg font-bold transition"
                          >
                            فتح المشروع
                          </button>
                        )}

                        {deleteConfirmId === proj.id ? (
                          <div className="flex items-center gap-1 bg-red-950 border border-red-800 rounded px-2 py-1 text-[11px]">
                            <span className="text-red-300 font-bold">تأكيد الحذف؟</span>
                            <button
                              onClick={() => {
                                onDeleteProject(proj.id);
                                setDeleteConfirmId(null);
                              }}
                              className="px-2 py-0.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded"
                            >
                              حذف
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeleteConfirmId(proj.id)}
                            className="p-1.5 text-slate-500 hover:text-red-400 transition hover:bg-red-950/40 rounded-lg"
                            title="حذف هذا المشروع من السجل"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
