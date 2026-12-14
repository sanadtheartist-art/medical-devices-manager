import * as XLSX from 'xlsx';
import type {
  Device,
  FieldNames,
  LabelSettings,
  MaintenanceContractRecord,
  PrintSettings,
} from '../types';
import {
  DEFAULT_LABEL_SETTINGS,
  adjustColor,
  escapeHtml,
  getContractStatus,
  getLabelRatioLayout,
  isBadCondition,
  isGoodCondition,
  normalizeCondition,
} from './devices.ts';

function getPrintLayoutCSS(settings: PrintSettings): string {
  const pageSize = ['A4', 'Letter', 'Legal'].includes(settings.pageSize) ? settings.pageSize : 'A4';
  const orientation = settings.orientation === 'portrait' ? 'portrait' : 'landscape';
  const margin = Math.min(30, Math.max(0, Number(settings.pageMarginMm) || 10));
  const fontSize = Math.min(16, Math.max(8, Number(settings.fontSize) || 11));
  const rowPadding = settings.rowDensity === 'compact' ? 3 : settings.rowDensity === 'comfortable' ? 9 : 6;
  const pageNumber = settings.showPageNumbers
    ? '@bottom-center{content:"صفحة " counter(page) " / " counter(pages);font:9pt sans-serif;color:#64748b}'
    : '';

  return `
    @page{size:${pageSize} ${orientation};margin:${margin}mm;${pageNumber}}
    *{-webkit-print-color-adjust:${settings.printColors ? 'exact' : 'economy'};print-color-adjust:${settings.printColors ? 'exact' : 'economy'}}
    body,.print-table{font-size:${fontSize}px}
    .print-table thead{display:${settings.repeatTableHeader ? 'table-header-group' : 'table-row-group'}}
    .print-table td,.print-table th{padding:${rowPadding}px}
    ${settings.printColors ? '' : '*{color:#111!important;background-color:#fff!important;border-color:#999!important;box-shadow:none!important}.print-table th{border:1px solid #111!important}'}
    ${settings.alternateRowColors ? '.print-table tbody tr:nth-child(even) td{background:#f8fafc}' : ''}
    ${settings.highlightConditions ? '.print-table tr.good td{background:rgba(16,185,129,.08)}.print-table tr.bad td{background:rgba(244,63,94,.08)}' : ''}
  `;
}

export function parseExcelFile(file: File): Promise<{ devices: Device[]; sheetName: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const buffer = ev.target?.result;
        if (!(buffer instanceof ArrayBuffer)) {
          reject(new Error('تعذر قراءة بيانات الملف'));
          return;
        }
        const data = new Uint8Array(buffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const firstSheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json<(string | number | undefined)[]>(firstSheet, { header: 1 });

        if (jsonData.length < 2) {
          reject(new Error('الملف لا يحتوي على بيانات'));
          return;
        }

        const header = (jsonData[0] || []).map((h) => (h ?? '').toString().trim());
        const colMap = {
          department: header.findIndex((h) => h.includes('القسم')),
          deviceName: header.findIndex((h) => h.includes('اسم الجهاز')),
          brand: header.findIndex((h) => h.includes('الماركه') || h.includes('الماركة')),
          model: header.findIndex((h) => h.includes('الموديل')),
          serialNumber: header.findIndex((h) => h.includes('الرقم المسلسل')),
          originCountry: header.findIndex((h) => h.includes('بلد')),
          supplyDate: header.findIndex((h) => h.includes('تاريخ')),
          maintenanceContract: header.findIndex((h) => h.includes('عقد')),
          condition: header.findIndex((h) => h.includes('الحاله') || h.includes('الحالة')),
          notes: header.findIndex((h) => h.includes('ملاحظات')),
        };

        const positional = colMap.department === -1;
        const imported: Device[] = [];

        for (let i = 1; i < jsonData.length; i++) {
          const row = jsonData[i];
          if (!row || row.length < 2) continue;

          const get = (key: keyof typeof colMap, fallbackIdx: number) => {
            const idx = positional ? fallbackIdx : colMap[key];
            return idx >= 0 && row[idx] !== undefined ? String(row[idx]).trim() : '';
          };

          const device: Device = {
            department: get('department', 0),
            deviceName: get('deviceName', 1),
            brand: get('brand', 2),
            model: get('model', 3),
            serialNumber: get('serialNumber', 4),
            originCountry: positional ? '' : get('originCountry', 5),
            supplyDate: positional ? '' : get('supplyDate', 6),
            maintenanceContract: positional ? 'لا يوجد' : get('maintenanceContract', 7) || 'لا يوجد',
            condition: normalizeCondition(positional ? get('condition', 5) : get('condition', 8)),
            notes: (positional ? get('notes', 6) : get('notes', 9)) || '-',
          };

          if (device.department || device.deviceName) {
            imported.push(device);
          }
        }

        resolve({ devices: imported, sheetName });
      } catch (err) {
        reject(err instanceof Error ? err : new Error('خطأ في قراءة الملف'));
      }
    };
    reader.onerror = () => reject(new Error('فشل فتح الملف'));
    reader.readAsArrayBuffer(file);
  });
}

export interface ExcelExportOptions {
  includePhotoLinks?: boolean;
}

export function exportToExcel(
  data: Device[],
  filename: string,
  fn: FieldNames,
  options: ExcelExportOptions = {}
): void {
  const includePhotoLinks = Boolean(options.includePhotoLinks);

  const exportData = data.map((d, i) => {
    const row: Record<string, string | number> = {
      '#': i + 1,
      [fn.department]: d.department,
      [fn.deviceName]: d.deviceName,
      [fn.brand]: d.brand,
      [fn.model]: d.model,
      [fn.serialNumber]: d.serialNumber,
      [fn.originCountry]: d.originCountry || '',
      [fn.supplyDate]: d.supplyDate || '',
      [fn.maintenanceContract]: d.maintenanceContract || 'لا يوجد',
      [fn.condition]: d.condition,
      [fn.notes]: d.notes,
    };
    if (includePhotoLinks) {
      row['روابط الصور'] = (d.photos || []).join('\n');
    }
    return row;
  });

  const ws = XLSX.utils.json_to_sheet(exportData);
  const cols = [
    { wch: 5 },
    { wch: 16 },
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 20 },
    { wch: 14 },
    { wch: 12 },
    { wch: 16 },
    { wch: 14 },
    { wch: 28 },
  ];
  if (includePhotoLinks) {
    cols.push({ wch: 48 });
  }
  ws['!cols'] = cols;
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'الأجهزة الطبية');
  const dateStr = new Date().toLocaleDateString('ar-EG').replace(/\//g, '-');
  XLSX.writeFile(wb, `${filename}_${dateStr}.xlsx`);
}

export function exportToCSV(data: Device[], filename: string, fn: FieldNames): void {
  const headers = [
    fn.department,
    fn.deviceName,
    fn.brand,
    fn.model,
    fn.serialNumber,
    fn.originCountry,
    fn.supplyDate,
    fn.maintenanceContract,
    fn.condition,
    fn.notes,
  ];

  const rows = data.map((d) =>
    [
      d.department,
      d.deviceName,
      d.brand,
      d.model,
      d.serialNumber,
      d.originCountry || '',
      d.supplyDate || '',
      d.maintenanceContract || 'لا يوجد',
      d.condition,
      d.notes,
    ]
      .map((v) => `"${(v || '').toString().replace(/"/g, '""')}"`)
      .join(',')
  );

  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function copyDevicesAsTSV(data: Device[], fn: FieldNames): Promise<void> {
  const headers = [
    fn.department,
    fn.deviceName,
    fn.brand,
    fn.model,
    fn.serialNumber,
    fn.originCountry,
    fn.supplyDate,
    fn.maintenanceContract,
    fn.condition,
    fn.notes,
  ].join('\t');

  const rows = data.map((d) =>
    [
      d.department,
      d.deviceName,
      d.brand,
      d.model,
      d.serialNumber,
      d.originCountry || '',
      d.supplyDate || '',
      d.maintenanceContract || 'لا يوجد',
      d.condition,
      d.notes,
    ].join('\t')
  );

  await navigator.clipboard.writeText([headers, ...rows].join('\n'));
}

export function exportToPDF(
  data: Device[],
  title: string,
  fn: FieldNames,
  ps: PrintSettings,
  facilityName: string
): boolean {
  const facility = ps.headerText || facilityName;
  const subtitle = ps.headerSubtitle || '';
  const now = new Date().toLocaleString('ar-EG');
  const pColor = ps.primaryColor || '#667eea';
  const pColorDark = adjustColor(pColor, -30);
  const allColumns: { key: keyof FieldNames; label: string; value: (device: Device) => string }[] = [
    { key: 'department', label: fn.department, value: (d) => d.department },
    { key: 'deviceName', label: fn.deviceName, value: (d) => d.deviceName },
    { key: 'brand', label: fn.brand, value: (d) => d.brand },
    { key: 'model', label: fn.model, value: (d) => d.model },
    { key: 'serialNumber', label: fn.serialNumber, value: (d) => d.serialNumber },
    { key: 'originCountry', label: fn.originCountry, value: (d) => d.originCountry || '-' },
    { key: 'supplyDate', label: fn.supplyDate, value: (d) => d.supplyDate || '-' },
    { key: 'maintenanceContract', label: fn.maintenanceContract, value: (d) => d.maintenanceContract || 'لا يوجد' },
    { key: 'condition', label: fn.condition, value: (d) => d.condition },
    { key: 'notes', label: fn.notes, value: (d) => d.notes },
  ];
  const columns = allColumns.filter((column) => ps.printFields?.[column.key] !== false);

  const rows = data
    .map((device, i) => {
      const cls = ps.highlightConditions
        ? isGoodCondition(device.condition) ? 'good' : isBadCondition(device.condition) ? 'bad' : ''
        : '';
      return `<tr class="${cls}">${
        ps.showRowNumbers ? `<td>${i + 1}</td>` : ''
      }${columns.map((column) => `<td>${escapeHtml(column.value(device))}</td>`).join('')}</tr>`;
    })
    .join('');
  const tableHeaders = `${ps.showRowNumbers ? '<th>#</th>' : ''}${columns
    .map((column) => `<th>${escapeHtml(column.label)}</th>`)
    .join('')}`;

  const watermarkCSS =
    ps.showWatermark && ps.watermark
      ? `.watermark{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-45deg);opacity:${
          (ps.watermarkOpacity || 12) / 100
        };z-index:10;pointer-events:none}.watermark img{max-width:400px;max-height:400px}`
      : '';

  const headerLogoHTML = ps.showHeaderLogo && ps.headerLogo
    ? `<img src="${ps.headerLogo}" style="max-height:50px;max-width:120px;object-fit:contain;margin-bottom:6px;border-radius:6px">`
    : '';
  const footerLogoHTML = ps.showFooterLogo && ps.footerLogo
    ? `<img src="${ps.footerLogo}" style="max-height:20px;max-width:40px;object-fit:contain;vertical-align:middle;margin:0 6px">`
    : '';

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
    <meta charset="UTF-8"><title>${escapeHtml(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{font-family:'Cairo',sans-serif;direction:rtl;padding:16px;font-size:11px;position:relative;color:#1e293b;background:#fff}
      .header{text-align:center;margin-bottom:16px;padding:16px;background:linear-gradient(135deg,${pColor},${pColorDark});color:#fff;border-radius:10px;position:relative;z-index:1}
      .header h1{font-size:18px;font-weight:900}
      .header p{font-size:11px;opacity:.9;margin-top:4px}
      .header .subtitle{font-size:12px;opacity:.92;margin-top:2px}
      .print-table{width:100%;border-collapse:collapse;font-size:10px;position:relative;z-index:1}
      th{background:${pColor};color:#fff;padding:8px 6px;font-weight:700;font-size:10px;text-align:right}
      td{border-bottom:1px solid #e2e8f0;vertical-align:top}
      .footer{text-align:center;margin-top:14px;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px;position:relative;z-index:1}
      ${watermarkCSS}
      ${getPrintLayoutCSS(ps)}
      @media print{body{padding:0}}
    </style></head><body>
    ${ps.showWatermark && ps.watermark ? `<div class="watermark"><img src="${ps.watermark}" alt=""></div>` : ''}
    ${ps.showHeader ? `<div class="header">
      ${headerLogoHTML}
      <h1>${escapeHtml(facility)}</h1>
      ${subtitle ? `<div class="subtitle">${escapeHtml(subtitle)}</div>` : ''}
      <p>${escapeHtml(title)} | إجمالي: ${data.length} جهاز${ps.showDate ? ` | تاريخ الطباعة: ${escapeHtml(now)}` : ''}</p>
    </div>` : ''}
    <table class="print-table"><thead><tr>${tableHeaders}</tr></thead><tbody>${rows}</tbody></table>
    ${ps.showFooter ? `<div class="footer">${footerLogoHTML}${escapeHtml(ps.footerText || 'DESIGNED BY : MAHMOUD SANAD')} | إجمالي الأجهزة: ${data.length}</div>` : ''}
    <script>window.onload=()=>window.print()</script></body></html>`;

  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  return true;
}

export function printDeviceReport(
  device: Device,
  fn: FieldNames,
  ps: PrintSettings,
  facilityName: string,
  options: { includePhotos?: boolean } = { includePhotos: true }
): boolean {
  const facility = ps.headerText || facilityName;
  const pColor = ps.primaryColor || '#667eea';
  const pColorDark = adjustColor(pColor, -30);
  const now = new Date().toLocaleString('ar-EG');
  const includePhotos = options.includePhotos !== false;
  const logs = device.maintenanceLogs || [];
  const devicePhotos = includePhotos ? device.photos || [] : [];

  const headerLogoHTML = ps.showHeaderLogo && ps.headerLogo
    ? `<img src="${ps.headerLogo}" style="max-height:48px;max-width:120px;object-fit:contain;margin-bottom:6px;border-radius:6px">`
    : '';
  const footerLogoHTML = ps.showFooterLogo && ps.footerLogo
    ? `<img src="${ps.footerLogo}" style="max-height:20px;max-width:40px;object-fit:contain;vertical-align:middle;margin:0 6px">`
    : '';
  const watermarkCSS =
    ps.showWatermark && ps.watermark
      ? `.watermark{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-35deg);opacity:${
          (ps.watermarkOpacity || 12) / 100
        };z-index:10;pointer-events:none}.watermark img{max-width:360px;max-height:360px}`
      : '';

  const logsRows = logs.length
    ? logs
        .map(
          (l, i) => `
        <tr>
          ${ps.showRowNumbers ? `<td>${i + 1}</td>` : ''}
          <td>${escapeHtml(l.date || '-')}</td>
          <td><strong>${escapeHtml(l.type || '-')}</strong></td>
          <td>${escapeHtml(l.performedBy || '-')}</td>
          <td>${escapeHtml(l.partsReplaced || '-')}</td>
          <td>${escapeHtml(l.cost || '-')}</td>
          <td>${escapeHtml(l.statusAfter || '-')}</td>
          <td>${escapeHtml(l.nextDueDate || '-')}</td>
          <td>
            ${escapeHtml(l.notes || '-')}
            ${
              includePhotos && l.photos && l.photos.length
                ? `<div class="mini-photos">${l.photos
                    .map((url) => `<img src="${url}" alt="">`)
                    .join('')}</div>`
                : ''
            }
          </td>
        </tr>`
        )
        .join('')
    : `<tr><td colspan="${ps.showRowNumbers ? 9 : 8}" style="text-align:center;padding:18px;color:#64748b">لا توجد سجلات صيانة مسجلة لهذا الجهاز حتى الآن</td></tr>`;

  const photosBlock = devicePhotos.length
    ? `<div class="section">
        <h3>📷 صور الجهاز</h3>
        <div class="photos-grid">${devicePhotos
          .map((url) => `<img src="${url}" alt="">`)
          .join('')}</div>
      </div>`
    : '';

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
    <meta charset="UTF-8"><title>تقرير صيانة جهاز - ${escapeHtml(device.deviceName)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{font-family:'Cairo',sans-serif;direction:rtl;padding:16px;color:#1e293b;background:#fff;font-size:11px}
      .header{text-align:center;padding:14px;background:linear-gradient(135deg,${pColor},${pColorDark});color:#fff;border-radius:10px;margin-bottom:14px}
      .header h1{font-size:18px;font-weight:900}
      .header p{font-size:11px;opacity:.9;margin-top:3px}
      .section{border:1px solid #cbd5e1;border-radius:10px;padding:12px;margin-bottom:14px;background:#fff}
      .section h3{font-size:13px;font-weight:800;color:${pColor};margin-bottom:10px;border-bottom:1px solid #e2e8f0;padding-bottom:6px}
      .specs-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
      .spec-item{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 10px}
      .spec-k{font-size:10px;color:#64748b;font-weight:600}
      .spec-v{font-size:12px;font-weight:800;color:#0f172a;margin-top:2px}
      .print-table{width:100%;border-collapse:collapse;font-size:10px}
      th{background:${pColor};color:#fff;padding:7px 6px;text-align:right;font-weight:700}
      td{padding:6px;border-bottom:1px solid #e2e8f0;vertical-align:top}
      .photos-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
      .photos-grid img{width:100%;height:110px;object-fit:cover;border-radius:8px;border:1px solid #cbd5e1}
      .mini-photos{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
      .mini-photos img{width:46px;height:46px;object-fit:cover;border-radius:5px;border:1px solid #cbd5e1}
      .footer{text-align:center;margin-top:14px;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px}
      ${watermarkCSS}
      ${getPrintLayoutCSS(ps)}
      @media print{body{padding:0}}
    </style></head><body>
    ${ps.showWatermark && ps.watermark ? `<div class="watermark"><img src="${ps.watermark}" alt=""></div>` : ''}
    ${ps.showHeader ? `<div class="header">
      ${headerLogoHTML}
      <h1>${escapeHtml(facility)}</h1>
      ${ps.headerSubtitle ? `<div>${escapeHtml(ps.headerSubtitle)}</div>` : ''}
      <p>التقرير الفني وسجل الصيانة للجهاز${ps.showDate ? ` | تاريخ التقرير: ${escapeHtml(now)}` : ''}</p>
    </div>` : ''}

    <div class="section">
      <h3>🔬 بيانات الجهاز الأساسية</h3>
      <div class="specs-grid">
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.deviceName)}</div><div class="spec-v">${escapeHtml(device.deviceName || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.department)}</div><div class="spec-v">${escapeHtml(device.department || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.condition)}</div><div class="spec-v">${escapeHtml(device.condition || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.brand)}</div><div class="spec-v">${escapeHtml(device.brand || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.model)}</div><div class="spec-v">${escapeHtml(device.model || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.serialNumber)}</div><div class="spec-v">${escapeHtml(device.serialNumber || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.originCountry)}</div><div class="spec-v">${escapeHtml(device.originCountry || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.supplyDate)}</div><div class="spec-v">${escapeHtml(device.supplyDate || '-')}</div></div>
        <div class="spec-item"><div class="spec-k">${escapeHtml(fn.maintenanceContract)}</div><div class="spec-v">${escapeHtml(device.maintenanceContract || 'لا يوجد')}</div></div>
      </div>
      ${
        device.notes && device.notes !== '-'
          ? `<div style="margin-top:8px;font-size:11px"><strong>${escapeHtml(fn.notes)}:</strong> ${escapeHtml(device.notes)}</div>`
          : ''
      }
    </div>

    ${photosBlock}

    <div class="section">
      <h3>🔧 سجل عمليات الصيانة (${logs.length})</h3>
      <table class="print-table">
        <thead>
          <tr>
            ${ps.showRowNumbers ? '<th>#</th>' : ''}<th>التاريخ</th><th>نوع الصيانة</th><th>الجهة / المهندس</th>
            <th>قطع الغيار</th><th>التكلفة</th><th>الحالة بعد الصيانة</th><th>الصيانة القادمة</th><th>ملاحظات وتقارير</th>
          </tr>
        </thead>
        <tbody>${logsRows}</tbody>
      </table>
    </div>

    ${ps.showFooter ? `<div class="footer">${footerLogoHTML}${escapeHtml(ps.footerText || 'DESIGNED BY : MAHMOUD SANAD')}</div>` : ''}
    <script>window.onload=()=>window.print()</script></body></html>`;

  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  return true;
}

export function printContractReport(
  contract: MaintenanceContractRecord,
  linkedDevices: Device[],
  fn: FieldNames,
  ps: PrintSettings,
  facilityName: string
): boolean {
  const facility = ps.headerText || facilityName;
  const pColor = ps.primaryColor || '#667eea';
  const pColorDark = adjustColor(pColor, -30);
  const now = new Date().toLocaleString('ar-EG');
  const status = getContractStatus(contract.startDate, contract.endDate);

  const headerLogoHTML = ps.showHeaderLogo && ps.headerLogo
    ? `<img src="${ps.headerLogo}" style="max-height:48px;max-width:120px;object-fit:contain;margin-bottom:6px;border-radius:6px">`
    : '';
  const footerLogoHTML = ps.showFooterLogo && ps.footerLogo
    ? `<img src="${ps.footerLogo}" style="max-height:20px;max-width:40px;object-fit:contain;vertical-align:middle;margin:0 6px">`
    : '';
  const watermarkCSS =
    ps.showWatermark && ps.watermark
      ? `.watermark{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-35deg);opacity:${
          (ps.watermarkOpacity || 12) / 100
        };z-index:10;pointer-events:none}.watermark img{max-width:360px;max-height:360px}`
      : '';

  const devicesRows = linkedDevices.length
    ? linkedDevices
        .map(
          (d, i) => `
        <tr class="${ps.highlightConditions ? isGoodCondition(d.condition) ? 'good' : isBadCondition(d.condition) ? 'bad' : '' : ''}">
          ${ps.showRowNumbers ? `<td>${i + 1}</td>` : ''}
          <td>${escapeHtml(d.department)}</td>
          <td><strong>${escapeHtml(d.deviceName)}</strong></td>
          <td>${escapeHtml(d.brand || '-')}</td>
          <td>${escapeHtml(d.model || '-')}</td>
          <td>${escapeHtml(d.serialNumber || '-')}</td>
          <td>${escapeHtml(d.condition || '-')}</td>
        </tr>`
        )
        .join('')
    : `<tr><td colspan="${ps.showRowNumbers ? 7 : 6}" style="text-align:center;padding:14px;color:#64748b">لا توجد أجهزة مرتبطة بهذا العقد</td></tr>`;

  const visitsRows = (contract.visits || []).length
    ? contract.visits
        .map(
          (v, i) => `
        <tr>
          ${ps.showRowNumbers ? `<td>${i + 1}</td>` : ''}
          <td>${escapeHtml(v.date || '-')}</td>
          <td><strong>${escapeHtml(v.visitType || '-')}</strong></td>
          <td>${escapeHtml(v.engineerName || '-')}</td>
          <td>
            ${escapeHtml(v.summary || '-')}
            ${
              v.photos && v.photos.length
                ? `<div class="mini-photos">${v.photos.map((u) => `<img src="${u}" alt="">`).join('')}</div>`
                : ''
            }
          </td>
        </tr>`
        )
        .join('')
    : `<tr><td colspan="${ps.showRowNumbers ? 5 : 4}" style="text-align:center;padding:14px;color:#64748b">لا توجد زيارات مسجلة</td></tr>`;

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
    <meta charset="UTF-8"><title>تقرير عقد صيانة - ${escapeHtml(contract.companyName)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{font-family:'Cairo',sans-serif;direction:rtl;padding:16px;color:#1e293b;background:#fff;font-size:11px}
      .header{text-align:center;padding:14px;background:linear-gradient(135deg,${pColor},${pColorDark});color:#fff;border-radius:10px;margin-bottom:14px}
      .header h1{font-size:18px;font-weight:900}
      .section{border:1px solid #cbd5e1;border-radius:10px;padding:12px;margin-bottom:14px}
      .section h3{font-size:13px;font-weight:800;color:${pColor};margin-bottom:10px;border-bottom:1px solid #e2e8f0;padding-bottom:6px}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
      .box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 10px}
      .k{font-size:10px;color:#64748b}
      .v{font-size:12px;font-weight:800;color:#0f172a;margin-top:2px}
      .print-table{width:100%;border-collapse:collapse;font-size:10px}
      th{background:${pColor};color:#fff;padding:7px 6px;text-align:right}
      td{padding:6px;border-bottom:1px solid #e2e8f0;vertical-align:top}
      .mini-photos{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
      .mini-photos img{width:48px;height:48px;object-fit:cover;border-radius:5px;border:1px solid #cbd5e1}
      .footer{text-align:center;margin-top:14px;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px}
      ${watermarkCSS}
      ${getPrintLayoutCSS(ps)}
      @media print{body{padding:0}}
    </style></head><body>
    ${ps.showWatermark && ps.watermark ? `<div class="watermark"><img src="${ps.watermark}" alt=""></div>` : ''}
    ${ps.showHeader ? `<div class="header">
      ${headerLogoHTML}
      <h1>${escapeHtml(facility)}</h1>
      ${ps.headerSubtitle ? `<div>${escapeHtml(ps.headerSubtitle)}</div>` : ''}
      <p>تقرير عقد الصيانة: ${escapeHtml(contract.companyName)}${ps.showDate ? ` | ${escapeHtml(now)}` : ''}</p>
    </div>` : ''}

    <div class="section">
      <h3>🏢 بيانات الشركة والعقد</h3>
      <div class="grid">
        <div class="box"><div class="k">الشركة</div><div class="v">${escapeHtml(contract.companyName)}</div></div>
        <div class="box"><div class="k">مسمى / رقم العقد</div><div class="v">${escapeHtml(contract.contractTitle || '-')}</div></div>
        <div class="box"><div class="k">الحالة</div><div class="v">${escapeHtml(status.label)}</div></div>
        <div class="box"><div class="k">نوع العقد</div><div class="v">${escapeHtml(contract.contractType || '-')}</div></div>
        <div class="box"><div class="k">تاريخ البداية</div><div class="v">${escapeHtml(contract.startDate || '-')}</div></div>
        <div class="box"><div class="k">تاريخ الانتهاء</div><div class="v">${escapeHtml(contract.endDate || '-')}</div></div>
        <div class="box"><div class="k">المسؤول / المهندس</div><div class="v">${escapeHtml(contract.contactPerson || '-')}</div></div>
        <div class="box"><div class="k">الهاتف</div><div class="v">${escapeHtml(contract.phone || '-')}</div></div>
        <div class="box"><div class="k">الزيارات (المنفذة / المخططة)</div><div class="v">${(contract.visits || []).length} / ${contract.plannedVisits || 0}</div></div>
      </div>
      ${contract.notes ? `<div style="margin-top:8px"><strong>ملاحظات:</strong> ${escapeHtml(contract.notes)}</div>` : ''}
    </div>

    <div class="section">
      <h3>🔬 الأجهزة المشمولة بالعقد (${linkedDevices.length})</h3>
      <table class="print-table">
        <thead><tr>${ps.showRowNumbers ? '<th>#</th>' : ''}<th>${escapeHtml(fn.department)}</th><th>${escapeHtml(fn.deviceName)}</th><th>${escapeHtml(fn.brand)}</th><th>${escapeHtml(fn.model)}</th><th>${escapeHtml(fn.serialNumber)}</th><th>${escapeHtml(fn.condition)}</th></tr></thead>
        <tbody>${devicesRows}</tbody>
      </table>
    </div>

    <div class="section">
      <h3>📅 سجل الزيارات (${(contract.visits || []).length})</h3>
      <table class="print-table">
        <thead><tr>${ps.showRowNumbers ? '<th>#</th>' : ''}<th>التاريخ</th><th>نوع الزيارة</th><th>المهندس</th><th>التفاصيل والصور</th></tr></thead>
        <tbody>${visitsRows}</tbody>
      </table>
    </div>

    ${ps.showFooter ? `<div class="footer">${footerLogoHTML}${escapeHtml(ps.footerText || 'DESIGNED BY : MAHMOUD SANAD')}</div>` : ''}
    <script>window.onload=()=>window.print()</script></body></html>`;

  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  return true;
}

export function printLabelsWindow(
  devices: Device[],
  fn: FieldNames,
  ps: PrintSettings,
  facilityName: string,
  ls: LabelSettings = DEFAULT_LABEL_SETTINGS,
  logoUrl = ''
): boolean {
  const facility = ps.headerText || facilityName;
  const pColor = ls.accentColor || ps.primaryColor || '#667eea';
  const pColorDark = adjustColor(pColor, -30);
  const vf = ls.visibleFields;

  const pageSizeCss =
    ls.pageSize === 'Sticker100x50'
      ? '100mm 50mm'
      : ls.pageSize === 'Sticker80x40'
      ? '80mm 40mm'
      : `${ls.pageSize} ${ls.orientation}`;

  const ratioLayout = getLabelRatioLayout(ls);
  const paddingPx = ratioLayout.paddingCss;
  const rowGapPx = `${ratioLayout.rowGapPx}px`;
  const titleSize = ratioLayout.titleSizePx;
  const bodyFontSize = ratioLayout.fontSizePx;
  const borderCss =
    ls.borderStyle === 'none' || ls.borderWidth === 0
      ? 'none'
      : `${ls.borderWidth}px ${ls.borderStyle} ${ls.preset === 'minimal' ? '#cbd5e1' : pColor}`;

  const headerLogoHTML = ps.headerLogo
    ? `<img src="${ps.headerLogo}" style="max-height:40px;max-width:100px;object-fit:contain;margin-bottom:4px;border-radius:4px">`
    : '';
  const miniLogoSrc = ps.headerLogo || logoUrl;
  const miniLogoHTML =
    ls.showLogoInLabel && miniLogoSrc
      ? `<img src="${miniLogoSrc}" style="height:16px;width:16px;object-fit:contain;border-radius:3px">`
      : '';

  const wmOpacity = (ls.watermarkOpacity ?? ps.watermarkOpacity ?? 12) / 100;
  const wmRotation = ls.watermarkRotation ?? -25;
  const wmScale = ls.watermarkScale ?? 65;
  const wmImage = ps.showWatermark && ps.watermark ? ps.watermark : '';
  const wmText = ls.watermarkText?.trim() || '';
  const hasWmContent = Boolean(wmImage || wmText);
  const showPageWm =
    hasWmContent && (ls.watermarkMode === 'page' || ls.watermarkMode === 'both');
  const showPerLabelWm =
    hasWmContent && (ls.watermarkMode === 'per-label' || ls.watermarkMode === 'both');

  const labelRatioCss = [
    ratioLayout.aspectRatioCss ? `aspect-ratio:${ratioLayout.aspectRatioCss}` : '',
    ls.labelMinHeightMm > 0 ? `min-height:${ls.labelMinHeightMm}mm` : '',
  ]
    .filter(Boolean)
    .join(';');

  const watermarkCSS = showPageWm
    ? `.watermark{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(${wmRotation}deg);opacity:${wmOpacity};z-index:50;pointer-events:none;text-align:center}
       .watermark img{max-width:${Math.round(320 * (wmScale / 65))}px;max-height:${Math.round(320 * (wmScale / 65))}px;display:block;margin:0 auto}
       .watermark-text{font-size:${Math.round(38 * (wmScale / 65))}px;font-weight:900;color:${pColor};white-space:nowrap;letter-spacing:1px}`
    : '';

  const perLabelWatermarkCSS = showPerLabelWm
    ? `.label-watermark{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:20;opacity:${wmOpacity};transform:rotate(${wmRotation}deg)}
       .label-watermark img{max-width:${wmScale}%;max-height:${wmScale}%;object-fit:contain}
       .label-watermark-text{font-size:${Math.round(Math.max(ls.fontSize + 7, 16) * (wmScale / 65))}px;font-weight:900;color:${pColor};white-space:nowrap;text-align:center}`
    : '';

  const buildWmInner = (isPerLabel: boolean) => {
    if (wmImage) return `<img src="${wmImage}" alt="">`;
    if (wmText) {
      return `<div class="${isPerLabel ? 'label-watermark-text' : 'watermark-text'}">${escapeHtml(wmText)}</div>`;
    }
    return '';
  };

  const cardsHtml = devices
    .map((d, idx) => {
      const condGood = isGoodCondition(d.condition);
      const condBad = isBadCondition(d.condition);
      const condBg = condGood ? '#dcfce7' : condBad ? '#ffe4e6' : '#fef3c7';
      const condFg = condGood ? '#166534' : condBad ? '#9f1239' : '#92400e';

      const facilityBar =
        ls.showFacilityInLabel || ls.showLogoInLabel || ls.customBadgeText
          ? `<div class="label-facility">
              <div class="lf-brand">${miniLogoHTML}${
              ls.showFacilityInLabel ? `<span>${escapeHtml(facility)}</span>` : ''
            }</div>
              ${ls.customBadgeText ? `<span class="lf-tag">${escapeHtml(ls.customBadgeText)}</span>` : ''}
            </div>`
          : '';

      const indexPrefix = vf.indexNumber ? `<span class="label-num">#${idx + 1}</span> ` : '';
      const deptPill = vf.department
        ? `<span class="label-dept">${escapeHtml(d.department || '—')}</span>`
        : '';

      const serialHtml = vf.serialNumber
        ? ls.highlightSerial
          ? `<div class="serial-box span-full"><span class="sb-key">${escapeHtml(fn.serialNumber)}:</span><span class="sb-val">${escapeHtml(d.serialNumber || '—')}</span></div>`
          : `<div class="label-field"><span class="lf-key">${escapeHtml(fn.serialNumber)}:</span><span class="lf-val">${escapeHtml(d.serialNumber || '—')}</span></div>`
        : '';

      const halfFields: string[] = [];
      if (vf.originCountry) {
        halfFields.push(
          `<div class="label-field"><span class="lf-key">${escapeHtml(fn.originCountry)}:</span><span class="lf-val">${escapeHtml(d.originCountry || '—')}</span></div>`
        );
      }
      if (vf.supplyDate) {
        halfFields.push(
          `<div class="label-field"><span class="lf-key">${escapeHtml(fn.supplyDate)}:</span><span class="lf-val">${escapeHtml(d.supplyDate || '—')}</span></div>`
        );
      }
      const originAndDateHtml = ratioLayout.isWide
        ? halfFields.join('')
        : halfFields.length
        ? `<div class="${halfFields.length === 2 ? 'label-half span-full' : ''}">${halfFields.join('')}</div>`
        : '';

      const conditionHtml = vf.condition
        ? ls.showConditionBadge
          ? `<div class="label-field"><span class="lf-key">${escapeHtml(fn.condition)}:</span><span class="cond-pill" style="background:${condBg};color:${condFg}">${escapeHtml(d.condition || '—')}</span></div>`
          : `<div class="label-field"><span class="lf-key">${escapeHtml(fn.condition)}:</span><span class="lf-val">${escapeHtml(d.condition || '—')}</span></div>`
        : '';

      return `
    <div class="device-label preset-${ls.preset}">
      ${showPerLabelWm ? `<div class="label-watermark">${buildWmInner(true)}</div>` : ''}
      ${facilityBar}
      <div class="label-header">
        <span class="label-title">${indexPrefix}${escapeHtml(d.deviceName || '—')}</span>
        ${deptPill}
      </div>
      <div class="label-body">
        ${vf.brand ? `<div class="label-field"><span class="lf-key">${escapeHtml(fn.brand)}:</span><span class="lf-val">${escapeHtml(d.brand || '—')}</span></div>` : ''}
        ${vf.model ? `<div class="label-field"><span class="lf-key">${escapeHtml(fn.model)}:</span><span class="lf-val">${escapeHtml(d.model || '—')}</span></div>` : ''}
        ${serialHtml}
        ${originAndDateHtml}
        ${vf.maintenanceContract ? `<div class="label-field"><span class="lf-key">${escapeHtml(fn.maintenanceContract)}:</span><span class="lf-val">${escapeHtml(d.maintenanceContract || 'لا يوجد')}</span></div>` : ''}
        ${conditionHtml}
        ${vf.notes && d.notes && d.notes !== '-' ? `<div class="label-field span-full"><span class="lf-key">${escapeHtml(fn.notes)}:</span><span class="lf-val">${escapeHtml(d.notes)}</span></div>` : ''}
      </div>
    </div>`;
    })
    .join('');

  const stripeCSS =
    ls.showAccentStripe && ls.preset === 'classic'
      ? `.device-label::before{content:'';position:absolute;top:0;right:0;width:5px;height:100%;background:linear-gradient(180deg,${pColor},${pColorDark})}
         .label-facility,.label-header,.label-body{padding-right:8px}`
      : '';

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
    <meta charset="UTF-8"><title>ملصقات الأجهزة</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{font-family:'Cairo',sans-serif;direction:rtl;padding:${ls.marginMm}mm;background:#fff;color:#1e293b}
      .print-header{text-align:center;margin-bottom:12px;padding:10px 14px;background:linear-gradient(135deg,${pColor},${pColorDark});color:#fff;border-radius:8px;position:relative;z-index:1}
      .print-header h2{font-size:16px;font-weight:800}
      .print-footer{text-align:center;margin-top:12px;font-size:10px;color:#718096;border-top:1px solid #e2e8f0;padding-top:8px;position:relative;z-index:1}
      .labels-grid{display:grid;grid-template-columns:repeat(${ls.columns},1fr);gap:${ls.gapMm}mm;position:relative;z-index:1}
      .device-label{border:${borderCss};border-radius:${ls.borderRadius}px;padding:${paddingPx};position:relative;overflow:hidden;page-break-inside:avoid;break-inside:avoid;background:#fff;display:flex;flex-direction:column;justify-content:space-between;${labelRatioCss}}
      ${stripeCSS}
      .label-facility{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;padding-bottom:4px;border-bottom:1px dashed #e2e8f0;font-size:${Math.max(ls.fontSize - 2, 8)}px;color:#475569;font-weight:700}
      .lf-brand{display:flex;align-items:center;gap:4px}
      .lf-tag{background:${pColor}18;color:${pColor};padding:1px 6px;border-radius:999px;font-weight:800}
      .label-header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:${ratioLayout.isWide ? '4px' : '6px'};flex-shrink:0}
      .label-title{font-size:${titleSize}px;font-weight:800;line-height:1.2}
      .label-num{font-size:${Math.max(bodyFontSize - 1, 8)}px;color:${pColor};font-weight:900}
      .label-dept{font-size:${Math.max(bodyFontSize - 2, 8)}px;color:#fff;background:${pColor};padding:2px 7px;border-radius:20px;font-weight:700;white-space:nowrap}
      .label-body{flex:1;min-height:0;display:grid;grid-template-columns:${ratioLayout.bodyCols === 2 ? '1fr 1fr' : '1fr'};column-gap:8px;row-gap:${rowGapPx};align-content:${ratioLayout.aspectRatioCss ? 'space-evenly' : 'start'}}
      .span-full{grid-column:1 / -1}
      .label-field{display:flex;align-items:baseline;gap:4px;font-size:${bodyFontSize}px;line-height:1.25;min-width:0}
      .lf-key{color:#64748b;font-weight:600;min-width:${ratioLayout.keyMinWidthPx}px;flex-shrink:0}
      .lf-val{color:#1e293b;font-weight:700;word-break:break-word;overflow-wrap:anywhere}
      .label-half{display:grid;grid-template-columns:1fr 1fr;gap:4px}
      .serial-box{display:flex;align-items:center;justify-content:space-between;gap:6px;background:#f8fafc;border:1px dashed #94a3b8;border-radius:6px;padding:2px 6px;font-size:${bodyFontSize}px}
      .sb-key{color:#64748b;font-weight:700}
      .sb-val{font-family:monospace;font-weight:800;letter-spacing:0.4px;color:#0f172a}
      .cond-pill{display:inline-block;padding:1px 7px;border-radius:999px;font-weight:800;font-size:${Math.max(bodyFontSize - 1, 8)}px}

      /* Preset: Modern Header Band */
      .device-label.preset-modern{padding:0}
      .device-label.preset-modern .label-facility{padding:4px 9px;margin-bottom:0;background:#f8fafc}
      .device-label.preset-modern .label-header{background:linear-gradient(135deg,${pColor},${pColorDark});color:#fff;padding:${ratioLayout.modernHeaderPadCss};margin-bottom:0}
      .device-label.preset-modern .label-num{color:#fff}
      .device-label.preset-modern .label-dept{background:rgba(255,255,255,0.22);color:#fff}
      .device-label.preset-modern .label-body{padding:${paddingPx}}

      /* Preset: Official Hospital Stamp */
      .device-label.preset-official{background:#fcfcfd}
      .device-label.preset-official .label-header{border-bottom:2px solid ${pColor};padding-bottom:5px}

      /* Preset: Minimal / Thermal */
      .device-label.preset-minimal{background:#fff}
      .device-label.preset-minimal .label-dept{background:#e2e8f0;color:#0f172a}
      .device-label.preset-minimal .label-header{border-bottom:1px solid #cbd5e1;padding-bottom:4px}

      ${watermarkCSS}
      ${perLabelWatermarkCSS}
      @media print{
        @page{size:${pageSizeCss};margin:${ls.marginMm}mm}
        body{padding:0}
      }
    </style></head><body>
    ${showPageWm ? `<div class="watermark">${buildWmInner(false)}</div>` : ''}
    ${
      ls.showPageHeader
        ? `<div class="print-header">
            ${headerLogoHTML}
            <h2>${escapeHtml(facility)}</h2>
            ${ps.headerSubtitle ? `<div style="font-size:12px;opacity:0.9">${escapeHtml(ps.headerSubtitle)}</div>` : ''}
          </div>`
        : ''
    }
    <div class="labels-grid">${cardsHtml}</div>
    ${
      ls.showPageFooter
        ? `<div class="print-footer">${escapeHtml(ps.footerText || 'DESIGNED BY : MAHMOUD SANAD')}</div>`
        : ''
    }
    <script>window.onload=()=>window.print()</script></body></html>`;

  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  return true;
}
