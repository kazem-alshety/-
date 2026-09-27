import React, { useState, useEffect } from 'react';
import { DoorWindowDesign, WorkshopProject } from './types/cad';
import { PRESET_TEMPLATES } from './data/templates';
import { PROFILE_SYSTEMS } from './data/profileSystems';
import { Header } from './components/Header';
import { Cad2DEditor } from './components/Cad2DEditor';
import { Viewer3D } from './components/Viewer3D';
import { CuttingOptimizer } from './components/CuttingOptimizer';
import { CostAndBom } from './components/CostAndBom';
import { TemplatesModal } from './components/TemplatesModal';
import { ProfileCrossSectionModal } from './components/ProfileCrossSectionModal';
import { ProjectsModal } from './components/ProjectsModal';
import { WorkshopPrintSheet } from './components/WorkshopPrintSheet';
import { ProjectsDropdown } from './components/ProjectsDropdown';
import { CustomModelWizard } from './components/CustomModelWizard';
import { GoogleDriveSyncModal } from './components/GoogleDriveSyncModal';
import { 
  getDriveSyncSettings, 
  getAccessToken, 
  saveProjectToGoogleDrive, 
  syncAllProjectsToGoogleDrive 
} from './services/googleDriveService';
import { Plus, Trash2, Copy, Sparkles, Layers } from 'lucide-react';

const STORAGE_KEY_CURRENT = 'aluwood_cad_current_project_v1';
const STORAGE_KEY_SAVED = 'aluwood_cad_saved_projects_v1';

export default function App() {
  // Initial default project
  const initialProject: WorkshopProject = {
    id: 'proj_default_1',
    projectName: 'مشروع فيلا الماجد - أبواب وشبابيك',
    customerName: 'أبو فهد القحطاني',
    customerPhone: '0551234567',
    currency: 'ر.س',
    designs: [
      PRESET_TEMPLATES[0], // Standard aluminum door
      PRESET_TEMPLATES[1], // Sliding Jumbo window
      PRESET_TEMPLATES[3], // Modern wood door
    ],
    activeDesignId: PRESET_TEMPLATES[0].id,
    costSettings: {
      aluminumPricePerKg: 38,
      glassPricePerSqM: 85,
      woodPricePerSqM: 110,
      gasketPricePerMeter: 4.5,
      laborHourRate: 45,
      profitMarginPercent: 25,
      taxPercent: 15,
    },
  };

  // State
  const [project, setProject] = useState<WorkshopProject>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CURRENT);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading current project', e);
    }
    return initialProject;
  });

  const [savedProjects, setSavedProjects] = useState<WorkshopProject[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SAVED);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Error loading saved projects', e);
    }
    return [];
  });

  // Active view tab
  const [activeTab, setActiveTab] = useState<'2d' | '3d' | 'optimizer' | 'costing'>('2d');

  // Modals
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isCustomWizardOpen, setIsCustomWizardOpen] = useState(false);
  const [isSectionOpen, setIsSectionOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isPrintSheetOpen, setIsPrintSheetOpen] = useState(false);
  const [isDriveSyncOpen, setIsDriveSyncOpen] = useState(false);

  // Real-time Google Drive sync (debounced when enabled)
  useEffect(() => {
    const settings = getDriveSyncSettings();
    if (!settings.realTimeSync) return;
    const token = getAccessToken();
    if (!token) return;

    const timer = setTimeout(async () => {
      try {
        await saveProjectToGoogleDrive(project, token);
      } catch (e) {
        console.warn('Real-time sync to drive error:', e);
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [project]);

  // Auto-sync when network comes back online
  useEffect(() => {
    const handleOnline = async () => {
      const settings = getDriveSyncSettings();
      if (!settings.autoSyncOnOnline) return;
      const token = getAccessToken();
      if (!token) return;

      try {
        await syncAllProjectsToGoogleDrive(project, savedProjects, token);
      } catch (e) {
        console.warn('Auto-sync on reconnect error:', e);
      }
    };

    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [project, savedProjects]);

  // Auto-save project to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(project));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }, [project]);

  // Current active design
  const activeDesign: DoorWindowDesign = 
    project.designs.find(d => d.id === project.activeDesignId) || project.designs[0] || PRESET_TEMPLATES[0];

  // Update active design
  const handleUpdateActiveDesign = (updated: DoorWindowDesign) => {
    const updatedDesigns = project.designs.map(d => d.id === updated.id ? updated : d);
    setProject({
      ...project,
      designs: updatedDesigns,
    });
  };

  // Switch active design
  const handleSelectDesign = (id: string) => {
    setProject({
      ...project,
      activeDesignId: id,
    });
  };

  // Add new design from template
  const handleAddDesignFromTemplate = (template: DoorWindowDesign) => {
    const newDesign: DoorWindowDesign = {
      ...template,
      id: `design_${Date.now()}`,
      nameAr: `${template.nameAr} (نسخة جديدة)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setProject({
      ...project,
      designs: [...project.designs, newDesign],
      activeDesignId: newDesign.id,
    });
  };

  // Create new custom design from Wizard
  const handleCreateCustomDesign = (newDesign: DoorWindowDesign) => {
    setProject({
      ...project,
      designs: [...project.designs, newDesign],
      activeDesignId: newDesign.id,
    });
  };

  // Duplicate current design
  const handleDuplicateCurrentDesign = () => {
    const duplicated: DoorWindowDesign = {
      ...activeDesign,
      id: `design_${Date.now()}`,
      nameAr: `${activeDesign.nameAr} (مكرر)`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setProject({
      ...project,
      designs: [...project.designs, duplicated],
      activeDesignId: duplicated.id,
    });
  };

  // Delete current design
  const handleDeleteDesign = (id: string) => {
    if (project.designs.length <= 1) {
      alert('يجب أن يحتوي المشروع على تصميم واحد على الأقل.');
      return;
    }
    const remaining = project.designs.filter(d => d.id !== id);
    setProject({
      ...project,
      designs: remaining,
      activeDesignId: remaining[0].id,
    });
  };

  // Save project to projects vault
  const handleSaveCurrentProject = (updatedProj: WorkshopProject) => {
    setProject(updatedProj);
    const existingIdx = savedProjects.findIndex(p => p.id === updatedProj.id);
    let newSavedList: WorkshopProject[];
    if (existingIdx !== -1) {
      newSavedList = [...savedProjects];
      newSavedList[existingIdx] = updatedProj;
    } else {
      newSavedList = [updatedProj, ...savedProjects];
    }
    setSavedProjects(newSavedList);
    localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(newSavedList));
    alert('تم حفظ المشروع بنجاح في سجل مشاريع الورشة!');
  };

  // Load project from vault
  const handleLoadProject = (proj: WorkshopProject) => {
    setProject(proj);
  };

  // Delete project from vault
  const handleDeleteProjectFromVault = (projId: string) => {
    const filtered = savedProjects.filter(p => p.id !== projId);
    setSavedProjects(filtered);
    localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(filtered));
  };

  // Import project from file
  const handleImportProject = (imported: WorkshopProject) => {
    setProject(imported);
    const existing = savedProjects.filter(p => p.id !== imported.id);
    const updated = [imported, ...existing];
    setSavedProjects(updated);
    localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(updated));
  };

  // Start fresh new project & auto-archive previous project
  const handleCreateNewProject = (customName?: string) => {
    // 1. Auto-save current project to saved projects vault
    const existingIdx = savedProjects.findIndex(p => p.id === project.id);
    let updatedSaved: WorkshopProject[];
    if (existingIdx !== -1) {
      updatedSaved = [...savedProjects];
      updatedSaved[existingIdx] = project;
    } else {
      updatedSaved = [project, ...savedProjects];
    }
    setSavedProjects(updatedSaved);
    localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(updatedSaved));

    // 2. Initialize fresh new project
    const newId = `proj_${Date.now()}`;
    const newName = customName || `مشروع جديد (${new Date().toLocaleDateString('ar-SA')})`;
    const newInitialDesign: DoorWindowDesign = {
      ...PRESET_TEMPLATES[0],
      id: `design_${Date.now()}`,
      nameAr: 'العنصر الرئيسي (شباك/باب)',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const newProject: WorkshopProject = {
      id: newId,
      projectName: newName,
      customerName: 'عميل جديد',
      customerPhone: '',
      currency: project.currency || 'ر.س',
      designs: [newInitialDesign],
      activeDesignId: newInitialDesign.id,
      costSettings: { ...project.costSettings },
    };

    setProject(newProject);
    localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(newProject));
    alert(`تم حفظ وأرشفة المشروع السابق "${project.projectName}" في سجل المشاريع بنجاح، وبدء مشروع جديد!`);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 font-['Cairo',sans-serif] text-slate-100 antialiased selection:bg-amber-500 selection:text-slate-950">
      {/* Top Main Navigation Header */}
      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        project={project}
        activeDesign={activeDesign}
        onOpenTemplates={() => setIsTemplatesOpen(true)}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenPrintSheet={() => setIsPrintSheetOpen(true)}
        onOpenGoogleDrive={() => setIsDriveSyncOpen(true)}
      />

      {/* Secondary Project Designs Sub-bar with ProjectsDropdown (Window/Modal Expandable Dropdown) */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-2 sm:px-3 py-1.5 flex items-center justify-between gap-2 text-xs select-none shrink-0 overflow-x-auto min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Projects & Designs Expandable Dropdown Window */}
          <ProjectsDropdown
            project={project}
            activeDesign={activeDesign}
            onSelectDesign={handleSelectDesign}
            onDeleteDesign={handleDeleteDesign}
            onDuplicateDesign={handleDuplicateCurrentDesign}
            onOpenTemplates={() => setIsTemplatesOpen(true)}
            onOpenCustomWizard={() => setIsCustomWizardOpen(true)}
            onOpenProjectsModal={() => setIsProjectsOpen(true)}
            onNewProject={handleCreateNewProject}
            onOpenGoogleDriveSync={() => setIsDriveSyncOpen(true)}
          />

          {/* Quick Create Custom Model Button */}
          <button
            onClick={() => setIsCustomWizardOpen(true)}
            title="إنشاء نموذج مخصص من الصفر (أبعاد وتفاصيل وقواطع مخصصة)"
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500/20 to-orange-500/20 hover:from-amber-500/30 hover:to-orange-500/30 text-amber-400 font-bold border border-amber-500/40 transition whitespace-nowrap text-[11px] shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">إنشاء نموذج مخصص</span>
          </button>

          {/* Templates Library button */}
          <button
            onClick={() => setIsTemplatesOpen(true)}
            title="إضافة عنصر من مكتبة النماذج الجاهزة"
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition whitespace-nowrap text-[11px] shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden md:inline">نماذج جاهزة</span>
          </button>

          {/* Duplicate Button */}
          <button
            onClick={handleDuplicateCurrentDesign}
            title="تكرار العنصر الحالي بنفس المقاسات"
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition whitespace-nowrap text-[11px] shrink-0"
          >
            <Copy className="w-3 h-3 text-cyan-400" />
            <span className="hidden lg:inline">تكرار</span>
          </button>
        </div>

        {/* System & Finish Pill info */}
        <div className="flex items-center gap-2 text-slate-400 text-[11px] shrink-0 whitespace-nowrap">
          <span className="text-slate-400">
            النظام:{' '}
            <strong className="text-white">
              {PROFILE_SYSTEMS.find(p => p.id === activeDesign.profileSpecId)?.series}
            </strong>
          </span>
          <span>•</span>
          <span className="font-mono text-amber-400">
            المحيط: {(2 * (activeDesign.overallWidthMm + activeDesign.overallHeightMm) / 1000).toFixed(2)} م
          </span>
        </div>
      </div>

      {/* Main Workspace Viewport */}
      <main className="flex-1 min-h-0 min-w-0 w-full overflow-hidden p-2 sm:p-3 bg-slate-950 flex flex-col">
        {activeTab === '2d' && (
          <Cad2DEditor
            design={activeDesign}
            onUpdateDesign={handleUpdateActiveDesign}
            onOpenSectionModal={() => setIsSectionOpen(true)}
            onNavigateToTab={setActiveTab}
          />
        )}

        {activeTab === '3d' && (
          <Viewer3D
            design={activeDesign}
            onUpdateDesign={handleUpdateActiveDesign}
          />
        )}

        {activeTab === 'optimizer' && (
          <CuttingOptimizer
            design={activeDesign}
          />
        )}

        {activeTab === 'costing' && (
          <CostAndBom
            design={activeDesign}
            costSettings={project.costSettings}
            onUpdateCostSettings={(updated) => setProject({ ...project, costSettings: updated })}
            currency={project.currency}
            onOpenPrintSheet={() => setIsPrintSheetOpen(true)}
          />
        )}
      </main>

      {/* Modals */}
      <TemplatesModal
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onSelectTemplate={handleAddDesignFromTemplate}
        onOpenCustomWizard={() => setIsCustomWizardOpen(true)}
      />

      <CustomModelWizard
        isOpen={isCustomWizardOpen}
        onClose={() => setIsCustomWizardOpen(false)}
        onCreateDesign={handleCreateCustomDesign}
      />

      <ProfileCrossSectionModal
        isOpen={isSectionOpen}
        onClose={() => setIsSectionOpen(false)}
        currentSpecId={activeDesign.profileSpecId}
        onSelectSpec={(specId) => handleUpdateActiveDesign({ ...activeDesign, profileSpecId: specId })}
      />

      <ProjectsModal
        isOpen={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        currentProject={project}
        savedProjects={savedProjects}
        onSaveCurrentProject={handleSaveCurrentProject}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProjectFromVault}
        onImportProject={handleImportProject}
        onNewProject={handleCreateNewProject}
        onOpenGoogleDriveSync={() => setIsDriveSyncOpen(true)}
      />

      <GoogleDriveSyncModal
        isOpen={isDriveSyncOpen}
        onClose={() => setIsDriveSyncOpen(false)}
        currentProject={project}
        savedProjects={savedProjects}
        onLoadProject={handleLoadProject}
      />

      {isPrintSheetOpen && (
        <WorkshopPrintSheet
          design={activeDesign}
          project={project}
          onClose={() => setIsPrintSheetOpen(false)}
        />
      )}
    </div>
  );
}
