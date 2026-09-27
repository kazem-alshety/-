import { DoorWindowDesign } from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';

/**
 * Generates an AutoCAD-compatible DXF R12 / R2000 file string
 * Ready for direct import into AutoCAD, CNC software, or Aluminum Saw controllers
 */
export function generateDXF(design: DoorWindowDesign): string {
  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const W = design.overallWidthMm;
  const H = design.overallHeightMm;
  const fw = spec.frameWidth;
  const sw = spec.sashWidth;

  const lines: string[] = [];

  // DXF Header
  lines.push('0', 'SECTION', '2', 'HEADER');
  lines.push('9', '$ACADVER', '1', 'AC1009'); // AutoCAD R11/R12 ASCII DXF (universal compatibility)
  lines.push('9', '$INSUNITS', '70', '4');    // Millimeters
  lines.push('0', 'ENDSEC');

  // TABLES Section (Layers)
  lines.push('0', 'SECTION', '2', 'TABLES');
  lines.push('0', 'TABLE', '2', 'LAYER', '70', '5');
  
  // Layer FRAME (Color 1 - Red)
  lines.push('0', 'LAYER', '2', 'FRAME', '70', '0', '62', '1', '6', 'CONTINUOUS');
  // Layer SASH (Color 3 - Green)
  lines.push('0', 'LAYER', '2', 'SASH', '70', '0', '62', '3', '6', 'CONTINUOUS');
  // Layer MULLION (Color 5 - Blue)
  lines.push('0', 'LAYER', '2', 'MULLION', '70', '0', '62', '5', '6', 'CONTINUOUS');
  // Layer GLASS (Color 4 - Cyan)
  lines.push('0', 'LAYER', '2', 'GLASS', '70', '0', '62', '4', '6', 'CONTINUOUS');
  // Layer DIMS (Color 7 - White/Yellow)
  lines.push('0', 'LAYER', '2', 'DIMS', '70', '0', '62', '2', '6', 'CONTINUOUS');

  lines.push('0', 'ENDTAB');
  lines.push('0', 'ENDSEC');

  // ENTITIES Section
  lines.push('0', 'SECTION', '2', 'ENTITIES');

  // Helper function to add a line
  const addLine = (x1: number, y1: number, x2: number, y2: number, layer: string) => {
    lines.push('0', 'LINE', '8', layer);
    lines.push('10', x1.toFixed(2), '20', y1.toFixed(2), '30', '0.0');
    lines.push('11', x2.toFixed(2), '21', y2.toFixed(2), '31', '0.0');
  };

  // Helper function to add a rectangle
  const addRect = (x: number, y: number, w: number, h: number, layer: string) => {
    addLine(x, y, x + w, y, layer);
    addLine(x + w, y, x + w, y + h, layer);
    addLine(x + w, y + h, x, y + h, layer);
    addLine(x, y + h, x, y, layer);
  };

  // Helper function to add text
  const addText = (text: string, x: number, y: number, height: number = 35, layer: string = 'DIMS') => {
    lines.push('0', 'TEXT', '8', layer);
    lines.push('10', x.toFixed(2), '20', y.toFixed(2), '30', '0.0');
    lines.push('40', height.toString());
    lines.push('1', text);
  };

  // 1. Outer Frame (Outer & Inner boundaries)
  addRect(0, 0, W, H, 'FRAME');
  addRect(fw, fw, W - 2 * fw, H - 2 * fw, 'FRAME');

  // Frame Miter 45-degree corner lines
  addLine(0, 0, fw, fw, 'FRAME');
  addLine(W, 0, W - fw, fw, 'FRAME');
  addLine(W, H, W - fw, H - fw, 'FRAME');
  addLine(0, H, fw, H - fw, 'FRAME');

  // 2. Mullions
  design.mullions.forEach(mul => {
    const th = mul.thicknessMm;
    if (mul.orientation === 'horizontal') {
      const y = mul.positionMm;
      addRect(fw, y - th / 2, W - 2 * fw, th, 'MULLION');
    } else {
      const x = mul.positionMm;
      addRect(x - th / 2, fw, th, H - 2 * fw, 'MULLION');
    }
  });

  // 3. Sashes and Glass
  design.sashes.forEach((sash, idx) => {
    const bayX = fw + (W - 2 * fw) * sash.xRatio;
    const bayY = fw + (H - 2 * fw) * sash.yRatio;
    const bayW = (W - 2 * fw) * sash.widthRatio;
    const bayH = (H - 2 * fw) * sash.heightRatio;

    if (sash.type !== 'fixed') {
      // Outer sash frame
      addRect(bayX, bayY, bayW, bayH, 'SASH');
      // Inner sash frame (profile thickness)
      addRect(bayX + sw, bayY + sw, Math.max(10, bayW - 2 * sw), Math.max(10, bayH - 2 * sw), 'SASH');
      // Glass
      addRect(bayX + sw + 5, bayY + sw + 5, Math.max(5, bayW - 2 * sw - 10), Math.max(5, bayH - 2 * sw - 10), 'GLASS');

      // Add sash type label
      const typeLabel = sash.type.includes('sliding') ? 'SLIDING SASH' : 'HINGED SASH';
      addText(`${typeLabel} #${idx + 1}`, bayX + bayW / 2 - 100, bayY + bayH / 2, 28, 'DIMS');
    } else {
      // Fixed glass pane
      addRect(bayX + 5, bayY + 5, Math.max(5, bayW - 10), Math.max(5, bayH - 10), 'GLASS');
      addText('FIXED GLASS', bayX + bayW / 2 - 80, bayY + bayH / 2, 28, 'DIMS');
    }
  });

  // 4. Dimensions (Outer Width & Height annotations)
  // Horizontal bottom dimension line
  const dimOffsetY = -120;
  addLine(0, dimOffsetY, W, dimOffsetY, 'DIMS');
  addLine(0, dimOffsetY - 25, 0, 0, 'DIMS');
  addLine(W, dimOffsetY - 25, W, 0, 'DIMS');
  addText(`WIDTH: ${W} mm`, W / 2 - 100, dimOffsetY - 50, 40, 'DIMS');

  // Vertical left dimension line
  const dimOffsetX = -150;
  addLine(dimOffsetX, 0, dimOffsetX, H, 'DIMS');
  addLine(dimOffsetX - 25, 0, 0, 0, 'DIMS');
  addLine(dimOffsetX - 25, H, 0, H, 'DIMS');
  addText(`HEIGHT: ${H} mm`, dimOffsetX - 120, H / 2, 40, 'DIMS');

  // Title Block Text
  addText(`PROJECT DESIGN: ${design.name}`, 0, H + 100, 45, 'DIMS');
  addText(`SYSTEM: ${spec.name} (${spec.series})`, 0, H + 50, 32, 'DIMS');

  // Close ENTITIES and DXF
  lines.push('0', 'ENDSEC');
  lines.push('0', 'EOF');

  return lines.join('\n');
}

/**
 * Triggers a download in the browser for DXF file
 */
export function downloadDXFFile(design: DoorWindowDesign, filename?: string) {
  const dxfString = generateDXF(design);
  const blob = new Blob([dxfString], { type: 'application/dxf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `${design.nameAr.replace(/\s+/g, '_')}_${design.overallWidthMm}x${design.overallHeightMm}.dxf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
