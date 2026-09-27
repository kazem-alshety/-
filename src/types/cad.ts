export type MaterialType = 'aluminum' | 'wood' | 'upvc' | 'glass';

export type ProfileFinish = 
  | 'alu_white' 
  | 'alu_black_matte' 
  | 'alu_silver_anodized' 
  | 'alu_bronze' 
  | 'alu_champagne' 
  | 'alu_wood_effect'
  | 'wood_oak'
  | 'wood_walnut'
  | 'wood_mahogany'
  | 'wood_beech'
  | 'wood_mdf_white';

export type GlassType = 
  | 'clear_single' 
  | 'clear_double' 
  | 'tinted_reflective_blue' 
  | 'tinted_reflective_grey' 
  | 'frosted_privacy' 
  | 'wood_panel_solid' 
  | 'wood_slats';

export type OpeningType = 
  | 'fixed'              // ثابت
  | 'hinged_left'         // مفصلي يمين/يسار
  | 'hinged_right'
  | 'sliding_2panel'      // سحاب ضلفتين
  | 'sliding_4panel'      // سحاب 4 ضلف
  | 'tilt_and_turn'       // قلاب ومفصلي
  | 'awning_top'          // قلاب علوي
  | 'double_door_french'; // باب دبل مفصلي

export interface ProfileSpec {
  id: string;
  name: string;
  nameAr: string;
  material: 'aluminum' | 'wood';
  series: string; // e.g. "جامبو 10سم", "شامي 45", "ثيرمال بريك 65", "خشب سويد 2 إنش"
  frameWidth: number; // in mm, e.g. 50mm, 60mm
  frameDepth: number; // in mm, e.g. 100mm, 45mm
  sashWidth: number;  // in mm, e.g. 45mm, 75mm
  mullionWidth: number; // in mm, e.g. 50mm
  weightPerMeterKg: number; // in kg/m, e.g. 1.2 kg/m
  standardBarLengthMm: number; // default 6000mm
  pricePerMeter: number; // in local currency
}

export interface SashConfig {
  id: string;
  type: OpeningType;
  xRatio: number; // 0 to 1 relative to parent bay
  yRatio: number; // 0 to 1
  widthRatio: number; // fraction of bay
  heightRatio: number;
  glassType: GlassType;
  isOpen?: boolean; // for 3D simulation
  openAngle?: number; // 0 to 90 degrees or 0 to 1 for sliding
  isDimensionLocked?: boolean; // قفل الحجم والأبعاد
  isPositionLocked?: boolean;  // قفل الموقع
  isInsert?: boolean;          // إدراج شباك أو باب داخل الفراغ
  insertCategory?: 'door' | 'window';
  insertSizeMode?: 'fit_cavity' | 'fixed_size'; // يتناسب مع الفراغ أو ثابت الحجم
  insertFixedDimensionsMm?: { width: number; height: number };
  customWidthMm?: number;      // عرض مخصص للضلفة
  customHeightMm?: number;     // ارتفاع مخصص للضلفة
  customProfileWidthMm?: number; // عرض قطاع الضلفة
}

export interface MullionDivider {
  id: string;
  orientation: 'vertical' | 'horizontal';
  positionMm: number; // position from left or bottom
  thicknessMm: number;
  isDimensionLocked?: boolean; // قفل الحجم والأبعاد
  isPositionLocked?: boolean;  // قفل الموقع
}

export interface HardwareItem {
  id: string;
  name: string;
  nameAr: string;
  category: 'hinge' | 'lock' | 'handle' | 'roller' | 'cremone' | 'gasket' | 'screw';
  quantity: number;
  unitPrice: number;
  unit: string;
}

export interface DoorWindowDesign {
  id: string;
  name: string;
  nameAr: string;
  category: 'door' | 'window' | 'curtain_wall' | 'partition';
  overallWidthMm: number;   // العرض الإجمالي بالملم
  overallHeightMm: number;  // الارتفاع الإجمالي بالملم
  
  // Custom independent side lengths (أطوال أضلاع مخصصة لكل جانب)
  hasCustomSides?: boolean;
  widthTopMm?: number;      // طول الضلع العلوي (عرض أعلى)
  widthBottomMm?: number;   // طول الضلع السفلي (عرض أسفل)
  heightLeftMm?: number;    // طول الضلع الأيسر (ارتفاع يسار)
  heightRightMm?: number;   // طول الضلع الأيمن (ارتفاع يمين)

  // Custom part dimensions (أبعاد قطع الباب والشباك)
  customFrameWidthMm?: number;   // عرض قطاع الحلق
  customFrameDepthMm?: number;   // عمق قطاع الحلق
  customSashWidthMm?: number;    // عرض قطاع الضلفة
  kickplateHeightMm?: number;    // ارتفاع اللوح السفلي / الصاج للباب

  profileSpecId: string;
  profileFinish: ProfileFinish;
  archHeightMm?: number;    // ارتفاع القوس إن وجد
  hasArch?: boolean;
  mullions: MullionDivider[]; // القواطع الأفقية والعمودية
  sashes: SashConfig[];
  customCuts?: CutPiece[];
  hardware: HardwareItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  isDimensionLocked?: boolean;
  isPositionLocked?: boolean;
  customTextureUrl?: string;       // صبغة وخامة مخصصة
  customTextureRoughness?: number; // خشونة الخامة
  customTextureMetalness?: number; // لمعان ومعدنية
  customTextureScale?: number;     // مقياس تكرار الخامة
  customTextureColor?: string;     // لون الصبغة الإضافي
}

export interface CutPiece {
  id: string;
  profileName: string;
  profileNameAr: string;
  lengthMm: number;
  quantity: number;
  angleLeftDeg: number;  // 45 or 90
  angleRightDeg: number; // 45 or 90
  componentType: 'frame' | 'sash' | 'mullion' | 'bead' | 'panel';
  label: string;
}

export interface LinearCutPlan {
  barIndex: number;
  standardLengthMm: number;
  usedLengthMm: number;
  remainingScrapMm: number;
  pieces: {
    pieceId: string;
    label: string;
    lengthMm: number;
    cutStartMm: number;
    cutEndMm: number;
    angleLeftDeg: number;
    angleRightDeg: number;
    color: string;
  }[];
}

export interface OptimizationResult {
  totalBarsRequired: number;
  totalProfileLengthUsedMm: number;
  totalProfileLengthScrapMm: number;
  scrapPercentage: number;
  reusableOffcutsCount: number;
  bladeKerfMm: number;
  plans: LinearCutPlan[];
}

export interface SheetCutPiece2D {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  quantity: number;
}

export interface Sheet2DPlan {
  sheetIndex: number;
  sheetWidthMm: number;
  sheetHeightMm: number;
  placements: {
    pieceId: string;
    label: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotated: boolean;
    color: string;
  }[];
  wastePercentage: number;
}

export interface CostingSummary {
  aluminumWeightKg: number;
  aluminumCost: number;
  woodAreaSqM: number;
  woodCost: number;
  glassAreaSqM: number;
  glassCost: number;
  hardwareCost: number;
  gasketMeters: number;
  gasketCost: number;
  fabricationLaborCost: number;
  installationCost: number;
  overheadCost: number;
  profitMarginPercent: number;
  subtotal: number;
  profitAmount: number;
  taxPercent: number;
  taxAmount: number;
  grandTotal: number;
}

export interface WorkshopProject {
  id: string;
  projectName: string;
  customerName: string;
  customerPhone?: string;
  deliveryDate?: string;
  currency: string;
  designs: DoorWindowDesign[];
  activeDesignId: string;
  costSettings: {
    aluminumPricePerKg: number;
    glassPricePerSqM: number;
    woodPricePerSqM: number;
    gasketPricePerMeter: number;
    laborHourRate: number;
    profitMarginPercent: number;
    taxPercent: number;
  };
}

export type PrecisionMode = 'workshop_1mm' | 'cnc_0_1mm' | 'micron_0_01mm';

export interface GenerationEngineConfig {
  precisionMode: PrecisionMode;
  toleranceMm: number;
  jointType: 'miter_45' | 'butt_90';
  thermalBreak: boolean;
  glazingType: 'single_6mm' | 'double_24mm' | 'triple_32mm';
  epdmGaskets: boolean;
  drainageSlots: boolean;
  renderQuality: 'standard' | 'high' | 'ultra_4k' | 'cinematic_8k';
  shadowsQuality: 'medium' | 'high' | 'ultra';
}

export type UnityTransformMode = 'translate' | 'rotate' | 'scale';
export type UnityShadingMode = 'shaded' | 'wireframe' | 'shaded_wireframe' | 'albedo';

export interface SelectedPartItem {
  id: string;
  type: 'frame' | 'mullion' | 'sash' | 'glass' | 'hardware';
  nameAr: string;
  subLabel?: string;
  dimensionsMm?: { width: number; height: number; depth?: number };
}
