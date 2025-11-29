import { AppDataSource } from '../config/database';
import { Sale } from '../entities/Sale';
import { Product } from '../entities/Product';

// For Node.js compatibility with jsPDF
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Add header and footer to PDF (same as frontend)
const addHeaderFooter = (doc: jsPDF, title: string, pageNumber: number, totalPages: number) => {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header
  doc.setFillColor(44, 62, 80); // Dark blue-grey
  doc.rect(0, 0, pageWidth, 25, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(title, pageWidth / 2, 15, { align: 'center' });

  // Footer
  doc.setFillColor(240, 240, 240);
  doc.rect(0, pageHeight - 15, pageWidth, 15, 'F');
  
  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  
  const today = new Date().toLocaleString('en-US', { 
    year: 'numeric', 
    month: 'short', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  doc.text(`Generated: ${today}`, 14, pageHeight - 8);
  doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth / 2, pageHeight - 8, { align: 'center' });
  doc.text('Logistics Management System', pageWidth - 14, pageHeight - 8, { align: 'right' });
};

interface MonthlyProfit {
  month: string;
  profit: number;
}

interface TopProduct {
  name: string;
  total_sold: number;
  total_profit: number;
}

// Generate Profit PDF (matches frontend exactly)
export async function generateProfitPDF(): Promise<Buffer> {
  const currentYear = new Date().getFullYear();
  const saleRepo = AppDataSource.getRepository(Sale);

  // Get monthly profits
  const monthlyDataRaw = await saleRepo
    .createQueryBuilder('sale')
    .select("EXTRACT(MONTH FROM sale.date)::INTEGER", 'month')
    .addSelect('SUM(sale.profit)', 'profit')
    .where("EXTRACT(YEAR FROM sale.date) = :year", { year: currentYear })
    .groupBy('month')
    .getRawMany();

  // Format monthly data to match frontend format
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const profits = new Array(12).fill(0);
  monthlyDataRaw.forEach((data: any) => {
    profits[data.month - 1] = parseFloat(data.profit) || 0;
  });

  const monthlyData: MonthlyProfit[] = months.map((month, index) => ({
    month,
    profit: profits[index]
  }));

  // Get top products
  const topProductsRaw = await saleRepo
    .createQueryBuilder('sale')
    .select('product.name', 'name')
    .addSelect('SUM(sale.quantitySold)', 'total_sold')
    .addSelect('SUM(sale.profit)', 'total_profit')
    .leftJoin('sale.product', 'product')
    .where("EXTRACT(YEAR FROM sale.date) = :year", { year: currentYear })
    .groupBy('product.name')
    .orderBy('SUM(sale.profit)', 'DESC')
    .limit(10)
    .getRawMany();

  const topProducts: TopProduct[] = topProductsRaw.map((product: any) => ({
    name: product.name || 'N/A',
    total_sold: parseInt(product.total_sold) || 0,
    total_profit: parseFloat(product.total_profit) || 0
  }));

  // Create PDF using jsPDF (same as frontend)
  const doc = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 35;

  addHeaderFooter(doc, 'PROFIT ANALYSIS REPORT', 1, 2);

  // Year info
  doc.setTextColor(52, 73, 94);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Year: ${currentYear}`, 14, yPos);
  yPos += 10;

  // Calculate totals
  const totalProfit = monthlyData.reduce((sum, m) => sum + m.profit, 0);
  const avgMonthly = totalProfit / 12;
  const maxMonth = monthlyData.length > 0 
    ? monthlyData.reduce((max, m) => m.profit > max.profit ? m : max, monthlyData[0])
    : { month: 'N/A', profit: 0 };
  
  // Summary box
  doc.setFillColor(200, 230, 201); // Light green
  doc.roundedRect(14, yPos, pageWidth - 28, 30, 3, 3, 'F');
  
  doc.setDrawColor(129, 199, 132);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, yPos, pageWidth - 28, 30, 3, 3, 'S');

  doc.setTextColor(27, 94, 32); // Dark green
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  
  const summaryY = yPos + 8;
  doc.text('ANNUAL SUMMARY', pageWidth / 2, summaryY, { align: 'center' });
  
  doc.setFontSize(10);
  const metricsY = summaryY + 8;
  const col1X = 30;
  const col2X = 100;
  const col3X = 170;
  const col4X = 240;
  
  doc.text('Total Annual Profit:', col1X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(`$${totalProfit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, col1X, metricsY + 6);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Avg Monthly:', col2X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(`$${avgMonthly.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, col2X, metricsY + 6);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Best Month:', col3X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(`${maxMonth.month}`, col3X, metricsY + 6);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Profitable Products:', col4X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(`${topProducts.length}`, col4X, metricsY + 6);

  yPos += 40;

  // New page for tables
  doc.addPage();
  addHeaderFooter(doc, 'PROFIT ANALYSIS - DETAILED BREAKDOWN', 2, 2);
  yPos = 35;

  // Monthly breakdown
  doc.setTextColor(52, 73, 94);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Monthly Profit Breakdown', 14, yPos);
  yPos += 5;

  let ytdTotal = 0;
  const monthlyTableData = monthlyData.map((m, index) => {
    ytdTotal += m.profit;
    let prevChange = '';
    if (index > 0 && monthlyData[index - 1].profit > 0) {
      const change = ((m.profit - monthlyData[index - 1].profit) / monthlyData[index - 1].profit) * 100;
      prevChange = `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
    }
    return [
      m.month,
      `$${m.profit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
      prevChange,
      `$${ytdTotal.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`
    ];
  });

  monthlyTableData.push([
    'TOTAL',
    `$${totalProfit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
    '-',
    '-'
  ]);

  autoTable(doc, {
    startY: yPos,
    head: [['Month', 'Profit', 'vs Previous', 'YTD Total']],
    body: monthlyTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [46, 125, 50], // Green
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 10,
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [50, 50, 50]
    },
    alternateRowStyles: {
      fillColor: [241, 248, 233]
    },
    columnStyles: {
      0: { halign: 'left', cellWidth: 40 },
      1: { halign: 'center', cellWidth: 50 },
      2: { halign: 'center', cellWidth: 40 },
      3: { halign: 'center', cellWidth: 50 }
    },
    didParseCell: function(data: any) {
      if (data.row.index === monthlyTableData.length - 1) {
        data.cell.styles.fillColor = [200, 230, 201];
        data.cell.styles.textColor = [27, 94, 32];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 10;
      }
    },
    margin: { left: 14 }
  });

  // Top products table
  yPos = (doc as any).lastAutoTable.finalY + 15;
  
  doc.setTextColor(52, 73, 94);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Top 10 Profitable Products', 14, yPos);
  yPos += 5;

  const productsTableData = topProducts.slice(0, 10).map((p, index) => {
    const pct = totalProfit > 0 ? (p.total_profit / totalProfit * 100) : 0;
    return [
      `#${index + 1}`,
      p.name,
      p.total_sold.toLocaleString(),
      `$${p.total_profit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
      `${pct.toFixed(1)}%`
    ];
  });

  autoTable(doc, {
    startY: yPos,
    head: [['Rank', 'Product', 'Units Sold', 'Total Profit', '% of Total']],
    body: productsTableData,
    theme: 'grid',
    headStyles: {
      fillColor: [21, 101, 192], // Blue
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 10,
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [50, 50, 50]
    },
    alternateRowStyles: {
      fillColor: [227, 242, 253]
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 20 },
      1: { halign: 'left', cellWidth: 80 },
      2: { halign: 'center', cellWidth: 35 },
      3: { halign: 'center', cellWidth: 40 },
      4: { halign: 'center', cellWidth: 25 }
    },
    margin: { left: 14, bottom: 20 }
  });

  // Convert to Buffer
  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  return pdfBuffer;
}

interface SaleData {
  product_name: string;
  quantity_sold: number;
  sell_price: number;
  total_profit: number;
  revenue: number;
  margin: number;
}

// Generate Sales PDF (matches frontend exactly)
export async function generateSalesPDF(period: string = 'month'): Promise<Buffer> {
  // Date range calculation
  const today = new Date();
  let startDate: Date;

  switch (period) {
    case 'day':
      startDate = new Date(today);
      startDate.setHours(0, 0, 0, 0);
      break;
    case 'week':
      startDate = new Date(today);
      startDate.setDate(today.getDate() - 7);
      break;
    case 'month':
      startDate = new Date(today.getFullYear(), today.getMonth(), 1);
      break;
    case 'year':
      startDate = new Date(today.getFullYear(), 0, 1);
      break;
    default:
      startDate = new Date(today.getFullYear(), today.getMonth(), 1);
  }

  // Get sales data
  const saleRepo = AppDataSource.getRepository(Sale);
  
  const salesDataRaw = await saleRepo
    .createQueryBuilder('sale')
    .select('sale.productId', 'product_id')
    .addSelect('product.name', 'name')
    .addSelect('product.sellPrice', 'sell_price')
    .addSelect('SUM(sale.quantitySold)', 'total_sold')
    .addSelect('SUM(sale.profit)', 'total_profit')
    .leftJoin('sale.product', 'product')
    .where('sale.date >= :startDate', { startDate })
    .groupBy('sale.productId')
    .addGroupBy('product.name')
    .addGroupBy('product.sellPrice')
    .getRawMany();

  // Format sales data to match frontend format
  const salesData: SaleData[] = salesDataRaw.map((item: any) => {
    const quantitySold = parseInt(item.total_sold) || 0;
    const sellPrice = parseFloat(item.sell_price) || 0;
    const revenue = quantitySold * sellPrice;
    const totalProfit = parseFloat(item.total_profit) || 0;
    const margin = revenue > 0 ? (totalProfit / revenue * 100) : 0;

    return {
      product_name: item.name || 'N/A',
      quantity_sold: quantitySold,
      sell_price: sellPrice,
      total_profit: totalProfit,
      revenue: revenue,
      margin: margin
    };
  });

  // Period text
  const periodText = period === 'day' ? 'Today' :
                     period === 'week' ? 'Last 7 Days' :
                     period === 'month' ? 'This Month' :
                     period === 'year' ? 'This Year' : period;
  
  // Create PDF using jsPDF (same as frontend)
  const doc = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 35;

  addHeaderFooter(doc, 'SALES REPORT', 1, 2);

  // Period info
  doc.setTextColor(52, 73, 94);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Period: ${periodText}`, 14, yPos);
  yPos += 10;

  // Calculate totals
  const totalSales = salesData.reduce((sum, s) => sum + s.quantity_sold, 0);
  const totalRevenue = salesData.reduce((sum, s) => sum + s.revenue, 0);
  const totalProfit = salesData.reduce((sum, s) => sum + s.total_profit, 0);
  const avgProfit = totalSales > 0 ? totalProfit / totalSales : 0;

  // Summary box
  doc.setFillColor(227, 242, 253); // Light blue
  doc.roundedRect(14, yPos, pageWidth - 28, 30, 3, 3, 'F');
  
  doc.setDrawColor(144, 202, 249);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, yPos, pageWidth - 28, 30, 3, 3, 'S');

  doc.setTextColor(13, 71, 161); // Dark blue
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  
  const summaryY = yPos + 8;
  doc.text('KEY METRICS', pageWidth / 2, summaryY, { align: 'center' });
  
  doc.setFontSize(10);
  const metricsY = summaryY + 8;
  const col1X = 30;
  const col2X = 100;
  const col3X = 170;
  const col4X = 240;
  
  doc.text('Total Units Sold:', col1X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(totalSales.toLocaleString(), col1X, metricsY + 6);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Total Revenue:', col2X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(`$${totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, col2X, metricsY + 6);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Total Profit:', col3X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(`$${totalProfit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`, col3X, metricsY + 6);
  
  doc.setFont('helvetica', 'bold');
  doc.text('Avg Profit/Unit:', col4X, metricsY);
  doc.setFont('helvetica', 'normal');
  doc.text(`$${avgProfit.toFixed(2)}`, col4X, metricsY + 6);

  yPos += 40;

  // New page for table
  doc.addPage();
  addHeaderFooter(doc, 'SALES REPORT - DETAILED BREAKDOWN', 2, 2);
  yPos = 35;

  doc.setTextColor(52, 73, 94);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Detailed Sales Breakdown', 14, yPos);
  yPos += 5;

  // Sales table
  const tableData = salesData.map(sale => [
    sale.product_name,
    sale.quantity_sold.toLocaleString(),
    `$${sale.sell_price.toFixed(2)}`,
    `$${sale.revenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
    `$${sale.total_profit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
    `${sale.margin.toFixed(1)}%`
  ]);

  // Add totals row
  const avgMargin = totalRevenue > 0 ? (totalProfit / totalRevenue * 100) : 0;
  tableData.push([
    'TOTAL',
    totalSales.toLocaleString(),
    '-',
    `$${totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
    `$${totalProfit.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`,
    `${avgMargin.toFixed(1)}%`
  ]);

  autoTable(doc, {
    startY: yPos,
    head: [['Product', 'Qty Sold', 'Unit Price', 'Revenue', 'Profit', 'Margin %']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: [26, 35, 126], // Deep blue
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 10,
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [50, 50, 50]
    },
    alternateRowStyles: {
      fillColor: [245, 245, 245]
    },
    columnStyles: {
      0: { halign: 'left', cellWidth: 70 },
      1: { halign: 'center', cellWidth: 25 },
      2: { halign: 'center', cellWidth: 30 },
      3: { halign: 'center', cellWidth: 35 },
      4: { halign: 'center', cellWidth: 35 },
      5: { halign: 'center', cellWidth: 25 }
    },
    didParseCell: function(data: any) {
      // Style the totals row
      if (data.row.index === tableData.length - 1) {
        data.cell.styles.fillColor = [227, 242, 253];
        data.cell.styles.textColor = [13, 71, 161];
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fontSize = 10;
      }
    },
    margin: { top: 35, bottom: 20, left: 14, right: 14 }
  });

  // Convert to Buffer
  const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
  return pdfBuffer;
}
