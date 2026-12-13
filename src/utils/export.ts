import * as XLSX from 'xlsx';
import type { Device, FieldNames, PrintSettings } from '../types';
import { adjustColor, escapeHtml, isBadCondition, isGoodCondition, normalizeCondition } from './devices';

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

export function exportToExcel(data: Device[], filename: string, fn: FieldNames): void {
  const exportData = data.map((d, i) => ({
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
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  ws['!cols'] = [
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
  const pageSize = ps.pageSize || 'A4';

  const rows = data
    .map((d, i) => {
      const cls = isGoodCondition(d.condition) ? 'good' : isBadCondition(d.condition) ? 'bad' : '';
      return `
      <tr class="${cls}">
        <td>${i + 1}</td>
        <td>${escapeHtml(d.department)}</td>
        <td>${escapeHtml(d.deviceName)}</td>
        <td>${escapeHtml(d.brand)}</td>
        <td>${escapeHtml(d.model)}</td>
        <td>${escapeHtml(d.serialNumber)}</td>
        <td>${escapeHtml(d.originCountry || '-')}</td>
        <td>${escapeHtml(d.supplyDate || '-')}</td>
        <td>${escapeHtml(d.maintenanceContract || 'لا يوجد')}</td>
        <td>${escapeHtml(d.condition)}</td>
        <td>${escapeHtml(d.notes)}</td>
      </tr>`;
    })
    .join('');

  const watermarkCSS =
    ps.showWatermark && ps.watermark
      ? `.watermark{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-45deg);opacity:${
          (ps.watermarkOpacity || 12) / 100
        };z-index:0;pointer-events:none}.watermark img{max-width:400px;max-height:400px}`
      : '';

  const headerLogoHTML = ps.headerLogo
    ? `<img src="${ps.headerLogo}" style="max-height:50px;max-width:120px;object-fit:contain;margin-bottom:6px;border-radius:6px">`
    : '';
  const footerLogoHTML = ps.footerLogo
    ? `<img src="${ps.footerLogo}" style="max-height:20px;max-width:40px;object-fit:contain;vertical-align:middle;margin:0 6px">`
    : '';

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
    <meta charset="UTF-8"><title>${escapeHtml(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Cairo',sans-serif;direction:rtl;padding:16px;font-size:11px;position:relative;color:#1e293b;background:#fff}
      .header{text-align:center;margin-bottom:16px;padding:16px;background:linear-gradient(135deg,${pColor},${pColorDark});color:#fff;border-radius:10px;position:relative;z-index:1}
      .header h1{font-size:18px;font-weight:900}
      .header p{font-size:11px;opacity:.9;margin-top:4px}
      .header .subtitle{font-size:12px;opacity:.92;margin-top:2px}
      table{width:100%;border-collapse:collapse;font-size:10px;position:relative;z-index:1}
      th{background:${pColor};color:#fff;padding:8px 6px;font-weight:700;font-size:10px;text-align:right}
      td{padding:6px;border-bottom:1px solid #e2e8f0;vertical-align:top}
      tr.good td{background:rgba(16,185,129,0.08)}
      tr.bad td{background:rgba(244,63,94,0.08)}
      .footer{text-align:center;margin-top:14px;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px;position:relative;z-index:1}
      ${watermarkCSS}
      @media print{@page{size:${pageSize};margin:1cm}body{padding:8px}}
    </style></head><body>
    ${ps.showWatermark && ps.watermark ? `<div class="watermark"><img src="${ps.watermark}" alt=""></div>` : ''}
    <div class="header">
      ${headerLogoHTML}
      <h1>${escapeHtml(facility)}</h1>
      ${subtitle ? `<div class="subtitle">${escapeHtml(subtitle)}</div>` : ''}
      <p>${escapeHtml(title)} | إجمالي: ${data.length} جهاز${ps.showDate ? ` | تاريخ الطباعة: ${escapeHtml(now)}` : ''}</p>
    </div>
    <table><thead><tr>
      <th>#</th><th>${escapeHtml(fn.department)}</th><th>${escapeHtml(fn.deviceName)}</th><th>${escapeHtml(fn.brand)}</th>
      <th>${escapeHtml(fn.model)}</th><th>${escapeHtml(fn.serialNumber)}</th><th>${escapeHtml(fn.originCountry)}</th>
      <th>${escapeHtml(fn.supplyDate)}</th><th>${escapeHtml(fn.maintenanceContract)}</th><th>${escapeHtml(fn.condition)}</th><th>${escapeHtml(fn.notes)}</th>
    </tr></thead><tbody>${rows}</tbody></table>
    <div class="footer">
      ${footerLogoHTML}${escapeHtml(ps.footerText || 'DESIGNED BY : MAHMOUD SANAD')} | إجمالي الأجهزة: ${data.length}
      ${ps.showPageNumbers ? ' | صفحة 1' : ''}
    </div>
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
  facilityName: string
): boolean {
  const facility = ps.headerText || facilityName;
  const pColor = ps.primaryColor || '#667eea';
  const pColorDark = adjustColor(pColor, -30);

  const headerLogoHTML = ps.headerLogo
    ? `<img src="${ps.headerLogo}" style="max-height:40px;max-width:100px;object-fit:contain;margin-bottom:4px;border-radius:4px">`
    : '';

  const watermarkCSS =
    ps.showWatermark && ps.watermark
      ? `.watermark{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-45deg);opacity:${
          (ps.watermarkOpacity || 12) / 100
        };z-index:0;pointer-events:none}.watermark img{max-width:300px;max-height:300px}`
      : '';

  const cardsHtml = devices
    .map(
      (d) => `
    <div class="device-label">
      <div class="label-header">
        <span class="label-title">${escapeHtml(d.deviceName || '—')}</span>
        <span class="label-dept">${escapeHtml(d.department || '—')}</span>
      </div>
      <div class="label-field"><span class="lf-key">${escapeHtml(fn.brand)}:</span><span class="lf-val">${escapeHtml(d.brand || '—')}</span></div>
      <div class="label-field"><span class="lf-key">${escapeHtml(fn.model)}:</span><span class="lf-val">${escapeHtml(d.model || '—')}</span></div>
      <div class="label-field"><span class="lf-key">${escapeHtml(fn.serialNumber)}:</span><span class="lf-val">${escapeHtml(d.serialNumber || '—')}</span></div>
      <div class="label-half">
        <div class="label-field"><span class="lf-key">${escapeHtml(fn.originCountry)}:</span><span class="lf-val">${escapeHtml(d.originCountry || '—')}</span></div>
        <div class="label-field"><span class="lf-key">${escapeHtml(fn.supplyDate)}:</span><span class="lf-val">${escapeHtml(d.supplyDate || '—')}</span></div>
      </div>
      <div class="label-field"><span class="lf-key">${escapeHtml(fn.maintenanceContract)}:</span><span class="lf-val">${escapeHtml(d.maintenanceContract || 'لا يوجد')}</span></div>
      <div class="label-field"><span class="lf-key">${escapeHtml(fn.condition)}:</span><span class="lf-val">${escapeHtml(d.condition || '—')}</span></div>
      ${
        d.notes && d.notes !== '-'
          ? `<div class="label-field"><span class="lf-key">${escapeHtml(fn.notes)}:</span><span class="lf-val">${escapeHtml(d.notes)}</span></div>`
          : ''
      }
    </div>`
    )
    .join('');

  const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
    <meta charset="UTF-8"><title>ملصقات الأجهزة</title>
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;800&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Cairo',sans-serif;direction:rtl;padding:16px;background:#fff;color:#1e293b}
      .print-header{text-align:center;margin-bottom:14px;padding:12px;background:linear-gradient(135deg,${pColor},${pColorDark});color:#fff;border-radius:8px;position:relative;z-index:1}
      .print-header h2{font-size:16px;font-weight:800}
      .print-footer{text-align:center;margin-top:14px;font-size:10px;color:#718096;border-top:1px solid #e2e8f0;padding-top:8px;position:relative;z-index:1}
      .labels-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;position:relative;z-index:1}
      .device-label{border:2px solid ${pColor};border-radius:10px;padding:12px;position:relative;overflow:hidden;page-break-inside:avoid;background:#fff}
      .device-label::before{content:'';position:absolute;top:0;right:0;width:5px;height:100%;background:linear-gradient(180deg,${pColor},${pColorDark})}
      .label-header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:10px;padding-right:8px}
      .label-title{font-size:13px;font-weight:800}
      .label-dept{font-size:10px;color:#fff;background:${pColor};padding:2px 8px;border-radius:20px;font-weight:700}
      .label-field{display:flex;gap:4px;margin-bottom:5px;font-size:11px;padding-right:8px}
      .lf-key{color:#718096;font-weight:600;min-width:70px;flex-shrink:0}
      .lf-val{color:#2d3748;font-weight:700}
      .label-half{display:grid;grid-template-columns:1fr 1fr;gap:4px}
      ${watermarkCSS}
      @media print{@page{margin:1cm}}
    </style></head><body>
    ${ps.showWatermark && ps.watermark ? `<div class="watermark"><img src="${ps.watermark}" alt=""></div>` : ''}
    <div class="print-header">
      ${headerLogoHTML}
      <h2>${escapeHtml(facility)}</h2>
      ${ps.headerSubtitle ? `<div style="font-size:12px;opacity:0.9">${escapeHtml(ps.headerSubtitle)}</div>` : ''}
    </div>
    <div class="labels-grid">${cardsHtml}</div>
    <div class="print-footer">${escapeHtml(ps.footerText || 'DESIGNED BY : MAHMOUD SANAD')}</div>
    <script>window.onload=()=>window.print()</script></body></html>`;

  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(html);
  win.document.close();
  return true;
}
