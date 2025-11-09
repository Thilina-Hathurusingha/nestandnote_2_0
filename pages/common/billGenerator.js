// billGenerator.js
// Requires jsPDF library
// <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>

function generateBillPDF(billNo, items, totalDiscount, grandTotal) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  // Shop details (centered)
  doc.setFontSize(14);
  doc.text("Nest & Note Bookshop and Diper House", 105, 20, { align: "center" });
  doc.setFontSize(11);
  doc.text("99/E/2 Galiganeliya, Seeduw, Kotugoda", 105, 28, { align: "center" });
  doc.text("Phone: 0704131901", 105, 34, { align: "center" });

  // Bill info
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toLocaleTimeString();

  doc.setFontSize(11);
  doc.text(`Bill No: ${billNo}`, 20, 50);
  doc.text(`Date: ${dateStr}`, 140, 50);
  doc.text(`Time: ${timeStr}`, 140, 56);

  // Table headers
  let startY = 70;
  doc.setFontSize(11);
  doc.text("Item", 20, startY);
  doc.text("Qty", 80, startY);
  doc.text("Unit Price", 110, startY);
  doc.text("Discount", 150, startY);
  doc.text("Total", 190, startY, { align: "right" });

  // Draw line under headers
  doc.line(20, startY + 2, 190, startY + 2);

  // Fill table rows
  let y = startY + 10;
  items.forEach(item => {
    doc.text(item.name, 20, y);
    doc.text(item.qty.toString(), 80, y);
    doc.text(item.price.toFixed(2), 110, y, { align: "right" });
    doc.text(item.discount.toFixed(2), 150, y, { align: "right" });
    doc.text(item.total.toFixed(2), 190, y, { align: "right" });
    y += 8;
  });

  // Totals
  y += 10;
  doc.setFontSize(12);
  doc.text(`Total Discount: Rs. ${totalDiscount.toFixed(2)}`, 150, y);
  y += 8;
  doc.text(`Grand Total: Rs. ${grandTotal.toFixed(2)}`, 150, y);

  // Open in new tab
  window.open(doc.output("bloburl"), "_blank");
}

// Make available globally
window.generateBillPDF = generateBillPDF;
