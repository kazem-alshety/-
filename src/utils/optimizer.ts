import { CutPiece, DoorWindowDesign, LinearCutPlan, OptimizationResult, ProfileSpec, Sheet2DPlan, SheetCutPiece2D } from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';

// Palette of colors for distinct cut pieces in visual diagrams
const PIECE_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#14b8a6', // teal
  '#6366f1', // indigo
  '#84cc16', // lime
];

/**
 * Extracts exact physical cut pieces from a Door/Window design
 */
export function extractCutsFromDesign(design: DoorWindowDesign): CutPiece[] {
  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const fw = spec.frameWidth; // mm
  const sw = spec.sashWidth;  // mm
  const mw = spec.mullionWidth;
  const cuts: CutPiece[] = [];

  const W = design.overallWidthMm;
  const H = design.overallHeightMm;

  // 1. Outer Frame (الحلق الخارجي)
  // 2 pieces horizontal (top and bottom)
  cuts.push({
    id: `frame_h_${Date.now()}_1`,
    profileName: spec.name,
    profileNameAr: `حلق أفقي (علوي/سفلي) - ${spec.nameAr}`,
    lengthMm: W,
    quantity: 2,
    angleLeftDeg: 45,
    angleRightDeg: 45,
    componentType: 'frame',
    label: `حلق عرض (${W} مم)`,
  });

  // 2 pieces vertical (left and right)
  cuts.push({
    id: `frame_v_${Date.now()}_2`,
    profileName: spec.name,
    profileNameAr: `حلق عمودي (قائم يمين/يسار) - ${spec.nameAr}`,
    lengthMm: H,
    quantity: 2,
    angleLeftDeg: 45,
    angleRightDeg: 45,
    componentType: 'frame',
    label: `حلق ارتفاع (${H} مم)`,
  });

  // 2. Mullions / Transoms (القواطع T)
  design.mullions.forEach((mul, index) => {
    if (mul.orientation === 'horizontal') {
      const length = Math.max(100, W - 2 * fw);
      cuts.push({
        id: `mullion_h_${index}`,
        profileName: `${spec.name} T-Mullion`,
        profileNameAr: `قاطع أفقي T (تي فريم)`,
        lengthMm: length,
        quantity: 1,
        angleLeftDeg: 90,
        angleRightDeg: 90,
        componentType: 'mullion',
        label: `قاطع أفقي T (${length} مم)`,
      });
    } else {
      const length = Math.max(100, H - 2 * fw);
      cuts.push({
        id: `mullion_v_${index}`,
        profileName: `${spec.name} T-Mullion`,
        profileNameAr: `قاطع عمودي T (تي فريم)`,
        lengthMm: length,
        quantity: 1,
        angleLeftDeg: 90,
        angleRightDeg: 90,
        componentType: 'mullion',
        label: `قاطع عمودي T (${length} مم)`,
      });
    }
  });

  // 3. Sashes (الضلف)
  design.sashes.forEach((sash, index) => {
    // Calculate sash opening dimensions
    const bayWidth = (W - 2 * fw) * sash.widthRatio;
    const bayHeight = (H - 2 * fw) * sash.heightRatio;

    if (sash.type !== 'fixed') {
      // Sliding or Hinged sash leaf profiles
      const sashW = Math.round(bayWidth);
      const sashH = Math.round(bayHeight);

      // 2 horizontal sash pieces
      cuts.push({
        id: `sash_h_${index}`,
        profileName: `${spec.name} Sash Profile`,
        profileNameAr: `مقطع ضلفة أفقي (ساش)`,
        lengthMm: sashW,
        quantity: 2,
        angleLeftDeg: 45,
        angleRightDeg: 45,
        componentType: 'sash',
        label: `ضلفة عرض [${index + 1}] (${sashW} مم)`,
      });

      // 2 vertical sash pieces
      cuts.push({
        id: `sash_v_${index}`,
        profileName: `${spec.name} Sash Profile`,
        profileNameAr: `مقطع ضلفة رأسي (ساش)`,
        lengthMm: sashH,
        quantity: 2,
        angleLeftDeg: 45,
        angleRightDeg: 45,
        componentType: 'sash',
        label: `ضلفة ارتفاع [${index + 1}] (${sashH} مم)`,
      });

      // Glazing beads (باكتة زجاج)
      const beadW = Math.max(50, sashW - 2 * sw);
      const beadH = Math.max(50, sashH - 2 * sw);
      cuts.push({
        id: `bead_h_${index}`,
        profileName: `${spec.name} Glazing Bead`,
        profileNameAr: `باكتة زجاج أفقية`,
        lengthMm: beadW,
        quantity: 2,
        angleLeftDeg: 45,
        angleRightDeg: 45,
        componentType: 'bead',
        label: `باكتة عرض (${beadW} مم)`,
      });
      cuts.push({
        id: `bead_v_${index}`,
        profileName: `${spec.name} Glazing Bead`,
        profileNameAr: `باكتة زجاج رأسية`,
        lengthMm: beadH,
        quantity: 2,
        angleLeftDeg: 45,
        angleRightDeg: 45,
        componentType: 'bead',
        label: `باكتة ارتفاع (${beadH} مم)`,
      });
    } else {
      // Fixed glass glazing beads inside outer frame
      const fixedBeadW = Math.max(50, Math.round(bayWidth));
      const fixedBeadH = Math.max(50, Math.round(bayHeight));
      cuts.push({
        id: `fixed_bead_h_${index}`,
        profileName: `${spec.name} Glazing Bead`,
        profileNameAr: `باكتة زجاج ثابت أفقي`,
        lengthMm: fixedBeadW,
        quantity: 2,
        angleLeftDeg: 45,
        angleRightDeg: 45,
        componentType: 'bead',
        label: `باكتة ثابت عرض (${fixedBeadW} مم)`,
      });
      cuts.push({
        id: `fixed_bead_v_${index}`,
        profileName: `${spec.name} Glazing Bead`,
        profileNameAr: `باكتة زجاج ثابت رأسي`,
        lengthMm: fixedBeadH,
        quantity: 2,
        angleLeftDeg: 45,
        angleRightDeg: 45,
        componentType: 'bead',
        label: `باكتة ثابت ارتفاع (${fixedBeadH} مم)`,
      });
    }
  });

  return cuts;
}

/**
 * 1D Linear Cutting Stock Optimizer (FFD / Best-Fit Decreasing)
 * Minimizes scrap and raw bar usage for aluminum & wood profiles
 */
export function optimizeLinearCutting(
  cuts: CutPiece[],
  standardLengthMm: number = 6000,
  sawKerfMm: number = 4
): OptimizationResult {
  // Flatten cut pieces by quantity
  interface FlattenedCut {
    id: string;
    label: string;
    lengthMm: number;
    angleLeftDeg: number;
    angleRightDeg: number;
    color: string;
  }

  const allItems: FlattenedCut[] = [];
  let colorIndex = 0;

  cuts.forEach((cut) => {
    const color = PIECE_COLORS[colorIndex % PIECE_COLORS.length];
    colorIndex++;
    for (let q = 0; q < cut.quantity; q++) {
      allItems.push({
        id: `${cut.id}_#${q + 1}`,
        label: cut.label,
        lengthMm: cut.lengthMm,
        angleLeftDeg: cut.angleLeftDeg,
        angleRightDeg: cut.angleRightDeg,
        color,
      });
    }
  });

  // Sort descending by length (longest items first - Best-Fit-Decreasing heuristic)
  allItems.sort((a, b) => b.lengthMm - a.lengthMm);

  // Filter out any invalid items larger than the standard bar length
  const validItems = allItems.filter(item => item.lengthMm <= standardLengthMm);
  const tooLongItems = allItems.filter(item => item.lengthMm > standardLengthMm);

  if (tooLongItems.length > 0) {
    console.warn('Some pieces exceed standard bar length:', tooLongItems);
  }

  const plans: LinearCutPlan[] = [];

  for (const item of validItems) {
    // Find best fitting bar (the one with least remaining space that can still fit the item + kerf)
    let bestBarIndex = -1;
    let minRemainingAfter = Infinity;

    for (let i = 0; i < plans.length; i++) {
      const plan = plans[i];
      const spaceNeeded = item.lengthMm + (plan.pieces.length > 0 ? sawKerfMm : 0);
      const remaining = plan.standardLengthMm - plan.usedLengthMm;

      if (remaining >= spaceNeeded) {
        const remainingAfter = remaining - spaceNeeded;
        if (remainingAfter < minRemainingAfter) {
          minRemainingAfter = remainingAfter;
          bestBarIndex = i;
        }
      }
    }

    if (bestBarIndex !== -1) {
      // Place in existing bar
      const plan = plans[bestBarIndex];
      const kerf = plan.pieces.length > 0 ? sawKerfMm : 0;
      const cutStart = plan.usedLengthMm + kerf;
      const cutEnd = cutStart + item.lengthMm;

      plan.pieces.push({
        pieceId: item.id,
        label: item.label,
        lengthMm: item.lengthMm,
        cutStartMm: cutStart,
        cutEndMm: cutEnd,
        angleLeftDeg: item.angleLeftDeg,
        angleRightDeg: item.angleRightDeg,
        color: item.color,
      });
      plan.usedLengthMm = cutEnd;
      plan.remainingScrapMm = plan.standardLengthMm - plan.usedLengthMm;
    } else {
      // Open new bar
      const newPlan: LinearCutPlan = {
        barIndex: plans.length + 1,
        standardLengthMm,
        usedLengthMm: item.lengthMm,
        remainingScrapMm: standardLengthMm - item.lengthMm,
        pieces: [
          {
            pieceId: item.id,
            label: item.label,
            lengthMm: item.lengthMm,
            cutStartMm: 0,
            cutEndMm: item.lengthMm,
            angleLeftDeg: item.angleLeftDeg,
            angleRightDeg: item.angleRightDeg,
            color: item.color,
          },
        ],
      };
      plans.push(newPlan);
    }
  }

  // Calculate statistics
  const totalBarsRequired = plans.length;
  const totalStandardMaterialMm = totalBarsRequired * standardLengthMm;
  const totalProfileLengthUsedMm = plans.reduce((acc, p) => acc + p.usedLengthMm, 0);
  const totalProfileLengthScrapMm = plans.reduce((acc, p) => acc + p.remainingScrapMm, 0);
  const scrapPercentage = totalStandardMaterialMm > 0 
    ? Number(((totalProfileLengthScrapMm / totalStandardMaterialMm) * 100).toFixed(1))
    : 0;

  // Remnants > 800mm are considered reusable in future jobs
  const reusableOffcutsCount = plans.filter(p => p.remainingScrapMm >= 800).length;

  return {
    totalBarsRequired,
    totalProfileLengthUsedMm,
    totalProfileLengthScrapMm,
    scrapPercentage,
    reusableOffcutsCount,
    bladeKerfMm: sawKerfMm,
    plans,
  };
}

/**
 * 2D Guillotine Sheet / Wood Panel Nesting Optimizer
 * For wooden boards (MDF, Plywood, Solid panels e.g. 2440x1220mm)
 */
export function optimize2DSheetCutting(
  pieces: SheetCutPiece2D[],
  sheetWidthMm: number = 2440,
  sheetHeightMm: number = 1220,
  bladeKerfMm: number = 4
): Sheet2DPlan[] {
  interface FlatPiece {
    id: string;
    label: string;
    width: number;
    height: number;
    color: string;
  }

  const items: FlatPiece[] = [];
  let colorIdx = 0;
  pieces.forEach(p => {
    const col = PIECE_COLORS[colorIdx % PIECE_COLORS.length];
    colorIdx++;
    for (let q = 0; q < p.quantity; q++) {
      items.push({
        id: `${p.id}_${q}`,
        label: p.label,
        width: p.widthMm,
        height: p.heightMm,
        color: col,
      });
    }
  });

  // Sort descending by area
  items.sort((a, b) => (b.width * b.height) - (a.width * a.height));

  const plans: Sheet2DPlan[] = [];

  // Simple Shelf Bin Packing for 2D sheets
  let currentSheet: Sheet2DPlan = {
    sheetIndex: 1,
    sheetWidthMm,
    sheetHeightMm,
    placements: [],
    wastePercentage: 100,
  };
  plans.push(currentSheet);

  let currentX = 0;
  let currentY = 0;
  let currentShelfHeight = 0;

  for (const item of items) {
    // Check normal orientation
    let w = item.width;
    let h = item.height;
    let rotated = false;

    // Check if it fits horizontally on current shelf
    if (currentX + w + bladeKerfMm > sheetWidthMm) {
      // Move to next shelf
      currentY += currentShelfHeight + bladeKerfMm;
      currentX = 0;
      currentShelfHeight = 0;
    }

    // Check if fits vertically on sheet
    if (currentY + h > sheetHeightMm) {
      // Start a new sheet
      currentSheet = {
        sheetIndex: plans.length + 1,
        sheetWidthMm,
        sheetHeightMm,
        placements: [],
        wastePercentage: 100,
      };
      plans.push(currentSheet);
      currentX = 0;
      currentY = 0;
      currentShelfHeight = 0;
    }

    // Place piece
    currentSheet.placements.push({
      pieceId: item.id,
      label: item.label,
      x: currentX,
      y: currentY,
      width: w,
      height: h,
      rotated,
      color: item.color,
    });

    currentX += w + bladeKerfMm;
    currentShelfHeight = Math.max(currentShelfHeight, h);
  }

  // Calculate waste percentages
  plans.forEach(sheet => {
    const totalArea = sheet.sheetWidthMm * sheet.sheetHeightMm;
    const usedArea = sheet.placements.reduce((sum, p) => sum + (p.width * p.height), 0);
    sheet.wastePercentage = Number((((totalArea - usedArea) / totalArea) * 100).toFixed(1));
  });

  return plans;
}
