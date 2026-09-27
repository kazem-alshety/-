import { DoorWindowDesign, WorkshopProject } from '../types/cad';
import { PROFILE_SYSTEMS } from '../data/profileSystems';

/**
 * Capture an SVG element or HTML container and download it as high-resolution PNG image
 */
export async function exportElementAsImage(
  elementId: string, 
  fileName: string = 'cad_diagram',
  scale: number = 2
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error(`العنصر ${elementId} غير موجود للتصدير`);
  }

  // If the target is an SVG element
  const svgEl = element.tagName.toLowerCase() === 'svg' ? (element as unknown as SVGElement) : element.querySelector('svg');
  if (svgEl) {
    const svgClone = svgEl.cloneNode(true) as SVGElement;
    
    // Ensure width and height attributes are explicit
    const bbox = svgEl.getBoundingClientRect();
    const width = bbox.width || 800;
    const height = bbox.height || 600;

    svgClone.setAttribute('width', `${width}`);
    svgClone.setAttribute('height', `${height}`);
    
    const svgData = new XMLSerializer().serializeToString(svgClone);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const URL = window.URL || window.webkitURL || window;
    const blobURL = URL.createObjectURL(svgBlob);
    
    const image = new Image();
    image.crossOrigin = 'anonymous';

    await new Promise((resolve, reject) => {
      image.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = width * scale;
          canvas.height = height * scale;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas 2D context not supported'));
            return;
          }

          // Dark professional blueprint background
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Draw grid pattern watermark
          ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
          ctx.lineWidth = 1;
          const gridSize = 40 * scale;
          for (let x = 0; x < canvas.width; x += gridSize) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvas.height);
            ctx.stroke();
          }
          for (let y = 0; y < canvas.height; y += gridSize) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvas.width, y);
            ctx.stroke();
          }

          // Draw the SVG
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

          // Add engineering title banner at the bottom
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(0, canvas.height - 50 * scale, canvas.width, 50 * scale);
          ctx.fillStyle = '#f59e0b';
          ctx.font = `bold ${14 * scale}px 'Cairo', sans-serif`;
          ctx.textAlign = 'right';
          ctx.fillText('مخطط تفصيلي هندسي - AluWood CAD Pro', canvas.width - 20 * scale, canvas.height - 20 * scale);

          ctx.fillStyle = '#94a3b8';
          ctx.font = `${11 * scale}px 'Cairo', monospace`;
          ctx.textAlign = 'left';
          ctx.fillText(new Date().toLocaleDateString('ar-SA'), 20 * scale, canvas.height - 20 * scale);

          // Convert to PNG download
          const pngUrl = canvas.toDataURL('image/png', 1.0);
          const downloadLink = document.createElement('a');
          downloadLink.href = pngUrl;
          downloadLink.download = `${fileName}.png`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          downloadLink.remove();
          URL.revokeObjectURL(blobURL);
          resolve(true);
        } catch (err) {
          reject(err);
        }
      };
      image.onerror = (err) => reject(err);
      image.src = blobURL;
    });
    return;
  }

  throw new Error('لم يتم العثور على رسم SVG لتصديره');
}

/**
 * Generate a printable PDF Engineering Sheet of the Parts Diagram
 * Creates a dedicated printable window with vector SVG, title block, and BOM cut table
 */
export function exportDiagramAsPdf(
  elementId: string,
  design: DoorWindowDesign,
  project?: WorkshopProject
): void {
  const element = document.getElementById(elementId);
  if (!element) {
    alert('تعذر العثور على المخطط للتصدير');
    return;
  }

  const svgEl = element.tagName.toLowerCase() === 'svg' ? (element as unknown as SVGElement) : element.querySelector('svg');
  const svgHtml = svgEl ? svgEl.outerHTML : element.innerHTML;

  const spec = PROFILE_SYSTEMS.find(p => p.id === design.profileSpecId) || PROFILE_SYSTEMS[0];
  const widthCm = (design.overallWidthMm / 10).toFixed(1);
  const heightCm = (design.overallHeightMm / 10).toFixed(1);
  const fw = spec.frameWidth;

  // Compute parts summary
  const frameWidth = design.overallWidthMm;
  const frameHeight = design.overallHeightMm;
  const mullions = design.mullions || [];
  const sashes = design.sashes || [];

  const printWindow = window.open('', '_blank', 'width=1100,height=850');
  if (!printWindow) {
    alert('يرجى السماح بالنوافذ المنبثقة لطباعة وتصدير PDF');
    return;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8">
      <title>مخطط أجزاء هندسي - ${design.nameAr} - ${project?.projectName || 'مشروع ورشة'}</title>
      <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
      <style>
        @page {
          size: A4 landscape;
          margin: 10mm;
        }
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        body {
          font-family: 'Cairo', sans-serif;
          background: #ffffff;
          color: #0f172a;
          padding: 16px;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .header-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2.5px solid #0f172a;
          padding-bottom: 10px;
          margin-bottom: 12px;
        }
        .brand-title {
          font-size: 18px;
          font-weight: 900;
          color: #d97706;
        }
        .sheet-title {
          font-size: 15px;
          font-weight: 800;
          color: #0f172a;
        }
        .meta-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 10px;
          margin-bottom: 12px;
          font-size: 11px;
        }
        .meta-item strong {
          color: #475569;
          font-weight: 600;
        }
        .meta-item span {
          font-weight: 800;
          color: #0f172a;
        }
        .main-layout {
          display: grid;
          grid-template-columns: 3fr 2fr;
          gap: 14px;
        }
        .cad-frame {
          border: 1.5px solid #334155;
          border-radius: 8px;
          background: #090d16;
          padding: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 400px;
        }
        .cad-frame svg {
          max-width: 100%;
          max-height: 420px;
          height: auto;
        }
        .parts-table-wrap {
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          overflow: hidden;
          background: #ffffff;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 10px;
          text-align: right;
        }
        th {
          background: #0f172a;
          color: #ffffff;
          padding: 6px 8px;
          font-weight: 700;
        }
        td {
          padding: 5px 8px;
          border-bottom: 1px solid #e2e8f0;
          font-family: 'JetBrains Mono', 'Cairo', monospace;
        }
        tr:nth-child(even) {
          background: #f8fafc;
        }
        .badge {
          display: inline-block;
          padding: 2px 5px;
          border-radius: 4px;
          font-size: 9px;
          font-weight: 700;
        }
        .badge-frame { background: #dbeafe; color: #1e40af; }
        .badge-mullion { background: #fef3c7; color: #92400e; }
        .badge-sash { background: #dcfce7; color: #166534; }
        .footer-sign {
          margin-top: 14px;
          padding-top: 8px;
          border-top: 1px dashed #cbd5e1;
          display: flex;
          justify-content: space-between;
          font-size: 10px;
          color: #64748b;
        }
        .no-print-bar {
          background: #0f172a;
          color: #ffffff;
          padding: 10px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          border-radius: 6px;
        }
        .print-btn {
          background: #f59e0b;
          color: #0f172a;
          font-weight: 800;
          padding: 6px 14px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-family: 'Cairo', sans-serif;
          font-size: 12px;
        }
        @media print {
          .no-print-bar { display: none !important; }
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="no-print-bar">
        <div>
          <strong>جاهز للحفظ والطباعة كـ PDF</strong>
          <span style="opacity: 0.8; font-size: 11px; margin-right: 8px;">(اختر "Save as PDF" من خيارات الطابعة)</span>
        </div>
        <button class="print-btn" onclick="window.print()">طباعة / حفظ PDF الآن</button>
      </div>

      <div class="header-bar">
        <div>
          <div class="brand-title">AluWood CAD Pro</div>
          <div style="font-size: 10px; color: #64748b;">نظام الهندسة والتصنيع الذكي للأبواب والشبابيك والواجهات</div>
        </div>
        <div style="text-align: left;">
          <div class="sheet-title">مخطط تفصيل الأجزاء ومقاسات القص</div>
          <div style="font-size: 10px; color: #64748b;">تاريخ التصدير: ${new Date().toLocaleDateString('ar-SA')}</div>
        </div>
      </div>

      <div class="meta-grid">
        <div class="meta-item">
          <strong>اسم المشروع:</strong>
          <span>${project?.projectName || 'مشروع ورشة'}</span>
        </div>
        <div class="meta-item">
          <strong>العميل:</strong>
          <span>${project?.customerName || 'غير محدد'}</span>
        </div>
        <div class="meta-item">
          <strong>العنصر:</strong>
          <span>${design.nameAr} (${design.category === 'door' ? 'باب' : design.category === 'window' ? 'شباك' : 'واجهة'})</span>
        </div>
        <div class="meta-item">
          <strong>النظام والقطاع:</strong>
          <span>${spec.series} (${spec.nameAr})</span>
        </div>
        <div class="meta-item">
          <strong>العرض الكلي:</strong>
          <span>${widthCm} سم (${design.overallWidthMm} مم)</span>
        </div>
        <div class="meta-item">
          <strong>الارتفاع الكلي:</strong>
          <span>${heightCm} سم (${design.overallHeightMm} مم)</span>
        </div>
        <div class="meta-item">
          <strong>العمق:</strong>
          <span>${spec.frameDepth} مم</span>
        </div>
        <div class="meta-item">
          <strong>نوع الزجاج:</strong>
          <span>${sashes[0]?.glassType || 'دبل شفاف 24مم'}</span>
        </div>
      </div>

      <div class="main-layout">
        <!-- 2D CAD Blueprint Visual -->
        <div class="cad-frame">
          ${svgHtml}
        </div>

        <!-- Cutting List & Parts Schedule -->
        <div class="parts-table-wrap">
          <table>
            <thead>
              <tr>
                <th>القطعة</th>
                <th>النوع</th>
                <th>الطول (مم)</th>
                <th>زاوية القص</th>
                <th>العدد</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>حلق أفقي (أعلى)</td>
                <td><span class="badge badge-frame">حلق رئيسي</span></td>
                <td>${frameWidth}</td>
                <td>45° / 45°</td>
                <td>1</td>
              </tr>
              <tr>
                <td>حلق أفقي (سفلي)</td>
                <td><span class="badge badge-frame">حلق رئيسي</span></td>
                <td>${frameWidth}</td>
                <td>45° / 45°</td>
                <td>1</td>
              </tr>
              <tr>
                <td>حلق رأسي (يمين)</td>
                <td><span class="badge badge-frame">حلق رئيسي</span></td>
                <td>${frameHeight}</td>
                <td>45° / 45°</td>
                <td>1</td>
              </tr>
              <tr>
                <td>حلق رأسي (يسار)</td>
                <td><span class="badge badge-frame">حلق رئيسي</span></td>
                <td>${frameHeight}</td>
                <td>45° / 45°</td>
                <td>1</td>
              </tr>
              ${mullions.map((m, i) => `
                <tr>
                  <td>قاطع ${m.orientation === 'vertical' ? 'رأسي' : 'أفقي'} (${i + 1})</td>
                  <td><span class="badge badge-mullion">قاطع وسطي</span></td>
                  <td>${m.orientation === 'vertical' ? frameHeight - 2 * fw : frameWidth - 2 * fw}</td>
                  <td>90° / 90°</td>
                  <td>1</td>
                </tr>
              `).join('')}
              ${sashes.map((s, i) => `
                <tr>
                  <td>ضلفة متحركة (${i + 1})</td>
                  <td><span class="badge badge-sash">ضلفة</span></td>
                  <td>${Math.round((frameWidth - 2 * fw) * s.widthRatio)} × ${Math.round((frameHeight - 2 * fw) * s.heightRatio)}</td>
                  <td>45°</td>
                  <td>1</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="footer-sign">
        <div>المصمم الفني: مهندس الورشة</div>
        <div>اعتماد مدير الإنتاج: ____________________</div>
        <div>توقيع واستلام العميل: ____________________</div>
      </div>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(htmlContent);
  printWindow.document.close();
}
