import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatCurrency, type Project } from '@/data/mockData';

export const exportProjectsToPDF = (projects: Project[], fileName?: string) => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  // Header band
  doc.setFillColor(33, 150, 243);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 70, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('Projektliste (Export)', 40, 36);
  doc.setFontSize(10);
  doc.text(`Erstellt am: ${new Date().toLocaleDateString('de-DE')}`, 40, 56);
  doc.text(`Projekte: ${projects.length}`, 220, 56);

  // Logo placeholder
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(1);
  doc.rect(720, 18, 90, 40);
  doc.text('LOGO', 748, 45);
  doc.setTextColor(32, 32, 32);

  autoTable(doc, {
    startY: 90,
    head: [[
      'Jobnummer',
      'Projekt',
      'PM',
      'Controller',
      'Status',
      'Prognose',
      'Angebot',
      'Aufwand',
    ]],
    body: projects.map((p) => ([
      p.jobnummer,
      p.jobname,
      p.projektManager,
      p.controller,
      p.status,
      formatCurrency(p.prognose),
      formatCurrency(p.angebot),
      formatCurrency(p.aufwand),
    ])),
    styles: { fontSize: 9, cellPadding: 4, textColor: [30, 30, 30] },
    headStyles: { fillColor: [230, 236, 250], textColor: [30, 50, 90], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 249, 252] },
    tableLineColor: [220, 224, 235],
    tableLineWidth: 0.5,
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 210 },
      2: { cellWidth: 90 },
      3: { cellWidth: 90 },
      4: { cellWidth: 70 },
      5: { cellWidth: 80 },
      6: { cellWidth: 80 },
      7: { cellWidth: 80 },
    },
  });

  doc.save(fileName ? `${fileName}.pdf` : 'projekte_export.pdf');
};
