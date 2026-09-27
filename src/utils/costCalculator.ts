import { CostingSummary, DoorWindowDesign, WorkshopProject } from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';
import { extractCutsFromDesign } from './optimizer';

export function calculateCosting(
  design: DoorWindowDesign,
  costSettings: WorkshopProject['costSettings']
): CostingSummary {
  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const cuts = extractCutsFromDesign(design);

  // 1. Calculate total profile length in meters
  const totalProfileLengthMm = cuts
    .filter(c => c.componentType !== 'bead') // beads are lighter/accessory
    .reduce((acc, c) => acc + c.lengthMm * c.quantity, 0);
  
  const totalProfileLengthM = totalProfileLengthMm / 1000;
  
  // Weight in kg (linear density)
  const isAlu = spec.material === 'aluminum';
  const aluminumWeightKg = isAlu 
    ? Number((totalProfileLengthM * spec.weightPerMeterKg).toFixed(2)) 
    : 0;
  
  const aluminumCost = isAlu 
    ? Number((aluminumWeightKg * costSettings.aluminumPricePerKg).toFixed(2))
    : Number((totalProfileLengthM * spec.pricePerMeter).toFixed(2));

  // 2. Glass area & Wood panels
  let glassAreaSqM = 0;
  let woodAreaSqM = 0;

  const fw = spec.frameWidth;
  const sw = spec.sashWidth;
  const W = design.overallWidthMm;
  const H = design.overallHeightMm;

  design.sashes.forEach(sash => {
    const bayW = (W - 2 * fw) * sash.widthRatio;
    const bayH = (H - 2 * fw) * sash.heightRatio;
    const effectiveW = sash.type === 'fixed' ? (bayW - 10) : (bayW - 2 * sw);
    const effectiveH = sash.type === 'fixed' ? (bayH - 10) : (bayH - 2 * sw);
    const areaSqM = Math.max(0, (effectiveW * effectiveH) / 1_000_000);

    if (sash.glassType === 'wood_panel_solid' || sash.glassType === 'wood_slats' || spec.material === 'wood') {
      woodAreaSqM += areaSqM;
    } else {
      glassAreaSqM += areaSqM;
    }
  });

  glassAreaSqM = Number(glassAreaSqM.toFixed(2));
  woodAreaSqM = Number(woodAreaSqM.toFixed(2));

  const glassCost = Number((glassAreaSqM * costSettings.glassPricePerSqM).toFixed(2));
  const woodCost = Number((woodAreaSqM * costSettings.woodPricePerSqM).toFixed(2));

  // 3. Hardware accessories
  const hardwareCost = design.hardware.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

  // 4. Gaskets & weatherstrips
  // Perimeter of frame + perimeter of sashes
  const perimeterM = (2 * (W + H)) / 1000;
  const sashPerimetersM = design.sashes.length * 2 * ((W * 0.5 + H) / 1000);
  const gasketMeters = Number((perimeterM + sashPerimetersM).toFixed(1));
  const gasketCost = Number((gasketMeters * costSettings.gasketPricePerMeter).toFixed(2));

  // 5. Fabrication Labor & Installation
  // Approx 3-5 hours for a door/window fabrication
  const estimatedLaborHours = Math.max(3, Number(((W * H) / (1000 * 1000) * 2.5).toFixed(1)));
  const fabricationLaborCost = Number((estimatedLaborHours * costSettings.laborHourRate).toFixed(2));
  const installationCost = Number((fabricationLaborCost * 0.35).toFixed(2)); // approx 35% of labor
  const overheadCost = Number(((aluminumCost + woodCost + glassCost + hardwareCost) * 0.08).toFixed(2)); // 8% workshop overhead

  const subtotal = Number((
    aluminumCost + 
    woodCost + 
    glassCost + 
    hardwareCost + 
    gasketCost + 
    fabricationLaborCost + 
    installationCost + 
    overheadCost
  ).toFixed(2));

  const profitAmount = Number((subtotal * (costSettings.profitMarginPercent / 100)).toFixed(2));
  const preTax = subtotal + profitAmount;
  const taxAmount = Number((preTax * (costSettings.taxPercent / 100)).toFixed(2));
  const grandTotal = Number((preTax + taxAmount).toFixed(2));

  return {
    aluminumWeightKg,
    aluminumCost,
    woodAreaSqM,
    woodCost,
    glassAreaSqM,
    glassCost,
    hardwareCost,
    gasketMeters,
    gasketCost,
    fabricationLaborCost,
    installationCost,
    overheadCost,
    profitMarginPercent: costSettings.profitMarginPercent,
    subtotal,
    profitAmount,
    taxPercent: costSettings.taxPercent,
    taxAmount,
    grandTotal,
  };
}
