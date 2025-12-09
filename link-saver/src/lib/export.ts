import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Product } from '@/types';

export function exportToExcel(products: Product[], filename = 'produtos') {
  const data = products.map((p) => ({
    'Título': p.title,
    'Plataforma': p.platform.toUpperCase(),
    'Preço Original': `${p.currencyOriginal === 'CNY' ? '¥' : '$'}${p.priceOriginal.toFixed(2)}`,
    'Preço BRL': `R$${p.priceBRL.toFixed(2)}`,
    'Loja': p.storeName,
    'Vendas': p.salesCount,
    'Categoria': p.category?.name || 'Sem categoria',
    'Notas': p.notes || '',
    'URL': p.url,
    'Data': new Date(p.createdAt).toLocaleDateString('pt-BR'),
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Produtos');

  // Auto-size columns
  const colWidths = Object.keys(data[0] || {}).map((key) => ({
    wch: Math.max(key.length, ...data.map((row) => String(row[key as keyof typeof row]).length)),
  }));
  worksheet['!cols'] = colWidths;

  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportToPDF(products: Product[], filename = 'produtos') {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text('Lista de Produtos', 14, 20);

  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 28);
  doc.text(`Total: ${products.length} produtos`, 14, 34);

  const tableData = products.map((p) => [
    p.title.substring(0, 40) + (p.title.length > 40 ? '...' : ''),
    p.platform.toUpperCase(),
    `R$${p.priceBRL.toFixed(2)}`,
    p.storeName.substring(0, 20) + (p.storeName.length > 20 ? '...' : ''),
    p.category?.name || '-',
  ]);

  autoTable(doc, {
    head: [['Título', 'Plataforma', 'Preço', 'Loja', 'Categoria']],
    body: tableData,
    startY: 40,
    styles: {
      fontSize: 8,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [59, 130, 246],
      textColor: 255,
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [245, 247, 250],
    },
  });

  doc.save(`${filename}.pdf`);
}
