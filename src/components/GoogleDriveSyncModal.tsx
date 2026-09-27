import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  CloudRain,
  Check, 
  RefreshCw, 
  X, 
  Download, 
  Upload, 
  Wifi, 
  WifiOff, 
  ShieldCheck, 
  LogOut, 
  AlertCircle,
  FolderSync,
  Sparkles,
  Layers,
  Clock
} from 'lucide-react';
import { User } from 'firebase/auth';
import { WorkshopProject } from '../types/cad';
import { 
  googleSignIn, 
  googleSignOut, 
  initAuth, 
  getAccessToken,
  getDriveSyncSettings, 
  saveDriveSyncSettings, 
  DriveSyncSettings, 
  DriveFileInfo, 
  listProjectsFromGoogleDrive, 
  saveProjectToGoogleDrive, 
  loadProjectFromGoogleDrive, 
  syncAllProjectsToGoogleDrive 
} from '../services/googleDriveService';

interface GoogleDriveSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: WorkshopProject;
  savedProjects: WorkshopProject[];
  onLoadProject: (project: WorkshopProject) => void;
  onProjectsUpdated?: (updatedList: WorkshopProject[]) => void;
}

export const GoogleDriveSyncModal: React.FC<GoogleDriveSyncModalProps> = ({
  isOpen,
  onClose,
  currentProject,
  savedProjects,
  onLoadProject,
  onProjectsUpdated,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncSettings, setSyncSettings] = useState<DriveSyncSettings>(getDriveSyncSettings());
  const [driveFiles, setDriveFiles] = useState<DriveFileInfo[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Monitor online / offline network state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser, authToken) => {
        setUser(authUser);
        setToken(authToken);
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch files from Drive when modal opens or user logs in
  useEffect(() => {
    if (isOpen && user && token) {
      refreshDriveFileList();
    }
  }, [isOpen, user, token]);

  const refreshDriveFileList = async () => {
    setIsLoadingFiles(true);
    try {
      const files = await listProjectsFromGoogleDrive();
      setDriveFiles(files);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  if (!isOpen) return null;

  // Handle Login
  const handleLogin = async () => {
    setIsLoggingIn(true);
    setStatusMessage(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setToken(res.accessToken);
        setStatusMessage({ text: `تم ربط حساب جوجل بنجاح: ${res.user.email}`, type: 'success' });
        refreshDriveFileList();
      }
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'فشل تسجيل الدخول بحساب جوجل', type: 'error' });
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    await googleSignOut();
    setUser(null);
    setToken(null);
    setDriveFiles([]);
    setStatusMessage({ text: 'تم تسجيل الخروج من حساب جوجل', type: 'info' });
  };

  // Toggle Auto-sync on online
  const handleToggleAutoSyncOnline = () => {
    const updated = {
      ...syncSettings,
      autoSyncOnOnline: !syncSettings.autoSyncOnOnline,
    };
    setSyncSettings(updated);
    saveDriveSyncSettings(updated);
  };

  // Toggle Real-time sync
  const handleToggleRealTimeSync = () => {
    const updated = {
      ...syncSettings,
      realTimeSync: !syncSettings.realTimeSync,
    };
    setSyncSettings(updated);
    saveDriveSyncSettings(updated);
  };

  // Sync All Now
  const handleSyncAllNow = async () => {
    if (!token && !getAccessToken()) {
      setStatusMessage({ text: 'يرجى تسجيل الدخول بحساب Google أولاً', type: 'error' });
      return;
    }
    setIsSyncing(true);
    setStatusMessage(null);
    try {
      const res = await syncAllProjectsToGoogleDrive(currentProject, savedProjects);
      const updatedSettings = {
        ...syncSettings,
        lastSyncTime: res.lastSyncTime,
      };
      setSyncSettings(updatedSettings);
      setStatusMessage({
        text: `تمت المزامنة بنجاح! تم حفظ ${res.count} مشروع في مجلد AluWood CAD على Google Drive`,
        type: 'success',
      });
      refreshDriveFileList();
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'فشلت المزامنة مع Google Drive', type: 'error' });
    } finally {
      setIsSyncing(false);
    }
  };

  // Restore Project from Drive
  const handleRestoreFromDrive = async (file: DriveFileInfo) => {
    const confirmRestore = window.confirm(`هل تريد استعادة المشروع "${file.name}" وتعيينه كمشروع نشط في الورشة؟`);
    if (!confirmRestore) return;

    try {
      const loaded = await loadProjectFromGoogleDrive(file.id);
      onLoadProject(loaded);
      setStatusMessage({ text: `تم استعادة المشروع "${loaded.projectName}" بنجاح!`, type: 'success' });
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'فشل تنزيل المشروع من Google Drive', type: 'error' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-amber-500/20 to-cyan-500/20 rounded-xl text-cyan-400 border border-cyan-500/30">
              <Cloud className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base flex items-center gap-2">
                <span>سحابة Google Drive وحفظ المشاريع</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 font-bold ${
                  isOnline ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                }`}>
                  {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  <span>{isOnline ? 'الإنترنت متصل' : 'أوفلاين (بدون إنترنت)'}</span>
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                مزامنة فورية وحفظ تلقائي لبيانات ومشاريع الورشة في مجلد مخصص على حسابك في جوجل درايف
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          
          {/* Status Alert Banner */}
          {statusMessage && (
            <div className={`p-3 rounded-xl text-xs flex items-center gap-2.5 ${
              statusMessage.type === 'success' 
                ? 'bg-emerald-950/70 border border-emerald-700/80 text-emerald-300' 
                : statusMessage.type === 'error'
                ? 'bg-red-950/70 border border-red-700/80 text-red-300'
                : 'bg-cyan-950/70 border border-cyan-700/80 text-cyan-300'
            }`}>
              {statusMessage.type === 'success' ? <Check className="w-4 h-4 shrink-0 text-emerald-400" /> : <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Account Authentication Card */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-slate-400 block">حساب Google Drive المرتبط:</span>

            {!user ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 shrink-0">
                    <Cloud className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-xs">لم يتم ربط حساب Google بعد</div>
                    <div className="text-[11px] text-slate-400">
                      اربط حسابك لتفعيل الحفظ السحابي، المزامنة الفورية، والنسخ الاحتياطي التلقائي
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLogin}
                  disabled={isLoggingIn || !isOnline}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                >
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                  <span>{isLoggingIn ? 'جاري الاتصال...' : 'تسجيل الدخول بحساب Google'}</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <div className="flex items-center gap-3 min-w-0">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="Profile" className="w-10 h-10 rounded-full border border-amber-500/50 shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center shrink-0">
                      {user.displayName?.charAt(0) || 'U'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-white text-xs truncate flex items-center gap-1.5">
                      <span>{user.displayName || 'مستخدم Google'}</span>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">{user.email}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleSyncAllNow}
                    disabled={isSyncing || !isOnline}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-xs transition shadow-md disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'جاري المزامنة...' : 'مزامنة الآن'}</span>
                  </button>

                  <button
                    onClick={handleLogout}
                    title="تسجيل الخروج من الحساب"
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-red-400 transition"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Sync Preferences & Toggles */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-slate-400 block">خيارات وتفضيلات المزامنة السحابية:</span>

            <div className="space-y-2.5">
              {/* Option 1: Instant Real-time Sync */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/60 border border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${syncSettings.realTimeSync ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-500'}`}>
                    <FolderSync className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-white">مزامنة فورية ولحظية (Real-time Sync)</div>
                    <div className="text-[11px] text-slate-400">
                      حفظ وتحديث المشروع تلقائياً في Google Drive عند إجراء أي تعديل على الأبعاد أو المقاطع
                    </div>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncSettings.realTimeSync}
                    onChange={handleToggleRealTimeSync}
                    disabled={!user}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>

              {/* Option 2: Auto-sync on Online */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-900/60 border border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${syncSettings.autoSyncOnOnline ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-500'}`}>
                    <Wifi className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-xs text-white">حفظ تلقائي عند توفر الإنترنت (Auto-Sync on Reconnect)</div>
                    <div className="text-[11px] text-slate-400">
                      رفع وحفظ التعديلات فور عودة اتصال الإنترنت في حال العمل أوفلاين
                    </div>
                  </div>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncSettings.autoSyncOnOnline}
                    onChange={handleToggleAutoSyncOnline}
                    disabled={!user}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                </label>
              </div>
            </div>

            {syncSettings.lastSyncTime && (
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>آخر مزامنة ناجحة مع Google Drive:</span>
                <span className="text-amber-400 font-mono">
                  {new Date(syncSettings.lastSyncTime).toLocaleString('ar-SA')}
                </span>
              </div>
            )}
          </div>

          {/* Cloud Backups in Google Drive */}
          {user && (
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-white">
                    النسخ الاحتياطية في Google Drive ({driveFiles.length})
                  </span>
                </div>

                <button
                  onClick={refreshDriveFileList}
                  disabled={isLoadingFiles}
                  className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                  <span>تحديث القائمة</span>
                </button>
              </div>

              {isLoadingFiles ? (
                <div className="p-6 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                  <span>جاري استرداد الملفات من Google Drive...</span>
                </div>
              ) : driveFiles.length === 0 ? (
                <div className="p-6 text-center text-slate-500 text-xs bg-slate-900/40 rounded-lg border border-slate-800 border-dashed">
                  لا توجد مشاريع مرفوعة بعد. انقر على "مزامنة الآن" لحفظ كافة مشاريعك في مجلد AluWood CAD على درايف.
                </div>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {driveFiles.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded bg-amber-500/10 text-amber-400 shrink-0">
                          <Cloud className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs text-white truncate">{f.name.replace('.aluwood', '')}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {new Date(f.modifiedTime).toLocaleDateString('ar-SA')} - {new Date(f.modifiedTime).toLocaleTimeString('ar-SA')}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRestoreFromDrive(f)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold transition shrink-0"
                        title="تنزيل وفتح هذا المشروع في الورشة"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>استعادة وفتح</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500 text-[11px]">
            المجلد السحابي: <strong className="text-slate-400">Google Drive / AluWood CAD Projects</strong>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold transition"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
