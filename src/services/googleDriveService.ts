import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  User, 
  signOut as fbSignOut 
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { WorkshopProject } from '../types/cad';

// 1. Initialize Firebase App safely (singleton)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);

// 2. Configure Google Auth Provider with least-privilege Drive scope
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');
provider.setCustomParameters({
  prompt: 'select_account',
});

// Cache access token in memory (never in localStorage per security guidelines)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export interface DriveSyncSettings {
  autoSyncOnOnline: boolean;
  realTimeSync: boolean;
  lastSyncTime: string | null;
}

export interface DriveFileInfo {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
}

const STORAGE_KEY_SYNC_SETTINGS = 'aluwood_drive_sync_settings_v1';

export const getDriveSyncSettings = (): DriveSyncSettings => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_SYNC_SETTINGS);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Failed to load drive sync settings', e);
  }
  return {
    autoSyncOnOnline: true,
    realTimeSync: false,
    lastSyncTime: null,
  };
};

export const saveDriveSyncSettings = (settings: DriveSyncSettings) => {
  try {
    localStorage.setItem(STORAGE_KEY_SYNC_SETTINGS, JSON.stringify(settings));
  } catch (e) {
    console.error('Failed to save drive sync settings', e);
  }
};

/**
 * Initialize Auth State Listener
 */
export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user && cachedAccessToken) {
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (onAuthFailure) onAuthFailure();
    }
  });
};

/**
 * Sign In With Google Popup
 */
export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('لم يتم استلام مفتاح الوصول من حساب جوجل (Failed to get access token)');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google Sign In Error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

/**
 * Sign Out
 */
export const googleSignOut = async () => {
  await fbSignOut(auth);
  cachedAccessToken = null;
};

/**
 * Get in-memory Access Token
 */
export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

/**
 * Helper: Find or Create "AluWood CAD Projects" folder in user's Google Drive
 */
async function getOrCreateAppFolder(token: string): Promise<string> {
  const folderName = 'AluWood CAD Projects';
  
  // Search for existing folder
  const query = encodeURIComponent(`name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
  const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (searchRes.ok) {
    const data = await searchRes.json();
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }
  }

  // Create folder if not found
  const meta = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(meta),
  });

  if (!createRes.ok) {
    throw new Error('فشل إنشاء مجلد AluWood CAD في Google Drive');
  }

  const created = await createRes.json();
  return created.id;
}

/**
 * Save / Update a Project in Google Drive
 */
export const saveProjectToGoogleDrive = async (
  project: WorkshopProject,
  token?: string | null
): Promise<{ fileId: string; name: string }> => {
  const authToken = token || cachedAccessToken;
  if (!authToken) {
    throw new Error('يرجى تسجيل الدخول بحساب Google للمزامنة');
  }

  const folderId = await getOrCreateAppFolder(authToken);
  const fileName = `${project.projectName.trim() || 'مشروع'}.aluwood`;

  // Check if file already exists in folder
  const query = encodeURIComponent(`name = '${fileName}' and '${folderId}' in parents and trashed = false`);
  const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });

  const payload = JSON.stringify(project, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });

  if (searchRes.ok) {
    const data = await searchRes.json();
    if (data.files && data.files.length > 0) {
      const existingFileId = data.files[0].id;
      // Update existing file content
      const updateRes = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
        body: blob,
      });

      if (!updateRes.ok) throw new Error('فشل تحديث ملف المشروع في Google Drive');
      return { fileId: existingFileId, name: fileName };
    }
  }

  // Create new multipart file
  const metadata = {
    name: fileName,
    parents: [folderId],
    mimeType: 'application/json',
  };

  const form = new FormData();
  form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  form.append('file', blob);

  const createRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authToken}`,
    },
    body: form,
  });

  if (!createRes.ok) {
    throw new Error('فشل رفع المشروع إلى Google Drive');
  }

  const created = await createRes.json();
  return { fileId: created.id, name: fileName };
};

/**
 * List All AluWood CAD projects in Google Drive
 */
export const listProjectsFromGoogleDrive = async (
  token?: string | null
): Promise<DriveFileInfo[]> => {
  const authToken = token || cachedAccessToken;
  if (!authToken) return [];

  try {
    const folderId = await getOrCreateAppFolder(authToken);
    const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });

    if (!res.ok) return [];
    const data = await res.json();
    return data.files || [];
  } catch (e) {
    console.error('Failed to list projects from Google Drive', e);
    return [];
  }
};

/**
 * Load / Download a project from Google Drive
 */
export const loadProjectFromGoogleDrive = async (
  fileId: string,
  token?: string | null
): Promise<WorkshopProject> => {
  const authToken = token || cachedAccessToken;
  if (!authToken) {
    throw new Error('غير مصرح - يرجى تسجيل الدخول بحساب Google');
  }

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });

  if (!res.ok) {
    throw new Error('فشل تنزيل المشروع من Google Drive');
  }

  const project = await res.json();
  return project;
};

/**
 * Sync All Local Projects (Current + Saved Vault) to Google Drive
 */
export const syncAllProjectsToGoogleDrive = async (
  currentProject: WorkshopProject,
  savedProjects: WorkshopProject[],
  token?: string | null
): Promise<{ count: number; lastSyncTime: string }> => {
  const authToken = token || cachedAccessToken;
  if (!authToken) {
    throw new Error('يرجى تسجيل الدخول أولاً بحساب Google للمزامنة');
  }

  const allProjects = [currentProject];
  savedProjects.forEach(p => {
    if (!allProjects.some(exist => exist.id === p.id)) {
      allProjects.push(p);
    }
  });

  let successCount = 0;
  for (const proj of allProjects) {
    try {
      await saveProjectToGoogleDrive(proj, authToken);
      successCount++;
    } catch (e) {
      console.warn(`Failed syncing project: ${proj.projectName}`, e);
    }
  }

  const now = new Date().toISOString();
  const currentSettings = getDriveSyncSettings();
  saveDriveSyncSettings({
    ...currentSettings,
    lastSyncTime: now,
  });

  return { count: successCount, lastSyncTime: now };
};
