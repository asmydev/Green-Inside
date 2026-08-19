import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Employee, Product, SaleLine } from "@/context/AppContext";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface SalesTableProps {
  sales: SaleLine[];
  employees: Employee[];
  products: Product[];
  onCancelSale: (saleId: string) => void;
}

export const SalesTable: React.FC<SalesTableProps> = ({ sales, employees, products, onCancelSale }) => {
  const getEmployeeName = (id: string) => employees.find((e) => e.id === id)?.name ?? "—";
  const getEmployeeRole = (id: string) => employees.find((e) => e.id === id)?.role ?? "";
  const getProductName = (id: string) => products.find((p) => p.id === id)?.name ?? "—";
  const getProductBasePrice = (id: string) => products.find((p) => p.id === id)?.basePrice ?? 0;

  const totalAmount = sales.reduce((sum, line) => sum + line.total, 0);

  const groupedByEmployee = sales.reduce(
    (acc, line) => {
      const existing = acc.get(line.employeeId);
      if (existing) {
        existing.push(line);
      } else {
        acc.set(line.employeeId, [line]);
      }
      return acc;
    },
    new Map<string, SaleLine[]>(),
  );

  const employeeOrder = new Map(employees.map((e, index) => [e.id, index]));

  const employeeGroups = Array.from(groupedByEmployee.entries())
    .map(([employeeId, lines]) => ({
      employeeId,
      lines,
      total: lines.reduce((sum, line) => sum + line.total, 0),
    }))
    .sort((a, b) => {
      const indexA = employeeOrder.get(a.employeeId) ?? Number.MAX_SAFE_INTEGER;
      const indexB = employeeOrder.get(b.employeeId) ?? Number.MAX_SAFE_INTEGER;
      return indexA - indexB;
    });

  const handleExportExcel = async () => {
    if (!employeeGroups.length) return;

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Ventes Personnels");

    // --- 1. Titre ---
    // Format: "VENTE AUX PERSONNELS GVMA MOIS DE [MOIS] [ANNEE]"
    const date = new Date();
    const month = new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(date).toUpperCase();
    const year = date.getFullYear();
    const title = `VENTE AUX PERSONNELS GVMA MOIS DE ${month} ${year}`;

    // Fusion des cellules B1:I4 pour le titre
    worksheet.mergeCells('B1:I4');
    const titleCell = worksheet.getCell('B1');
    titleCell.value = title;
    titleCell.font = { name: 'Arial', size: 16, bold: true, underline: true, color: { argb: '008000' } }; // Vert
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

    // --- 2. En-têtes du tableau (Ligne 6 mais on laisse une marge) ---
    // On commence réellement le tableau à partir de la ligne 6 (pour laisser le titre respirer)
    // Colonnes : A (vide), B (S/C), C (Personnel), D (Fonction), E (Produit), F (Quantité), G (Prix Normal x Qté), H (Prix réduit), I (Total)
    const headerRowIdx = 6;
    const headers = ["S/C", "Personnel", "Fonction", "Produit", "Quantité", "Prix Normal x Qté (FCFA)", "Prix réduit 25% (FCFA)", "Total (FCFA)"];

    // Définition des colonnes (largeurs approximatives)
    worksheet.columns = [
      { width: 5 },  // A (Marge gauche)
      { width: 8, key: 'sc' }, // B
      { width: 25, key: 'personnel' }, // C
      { width: 15, key: 'fonction' }, // D
      { width: 25, key: 'produit' }, // E
      { width: 10, key: 'qte' }, // F
      { width: 20, key: 'totalNormal' }, // G
      { width: 15, key: 'prix' }, // H
      { width: 15, key: 'total' }, // I
    ];

    const headerRow = worksheet.getRow(headerRowIdx);
    // On assigne les valeurs aux cellules B->H
    headers.forEach((h, i) => {
      const cell = headerRow.getCell(i + 2); // B=2
      cell.value = h;
      cell.font = { bold: true };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });

    // --- 3. Données ---
    let totalNormalAmount = 0;
    let currentRowIdx = headerRowIdx + 1;
    let indexGroup = 1;

    employeeGroups.forEach((group) => {
      const startRow = currentRowIdx;
      const totalLines = group.lines.length;

      group.lines.forEach((line, lineIdx) => {
        const row = worksheet.getRow(currentRowIdx);

        // Colonne E: Produit
        const cellProd = row.getCell(5);
        cellProd.value = getProductName(line.productId);
        cellProd.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        cellProd.alignment = { vertical: 'middle', horizontal: 'left' };

        // Colonne F: Quantité
        const cellQty = row.getCell(6);
        cellQty.value = line.quantity;
        cellQty.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        cellQty.alignment = { vertical: 'middle', horizontal: 'center' };

        // Ajout du label "TOTAL" à la fin de la colonne quantité (sur la dernière ligne du groupe pour le total général ?)
        // Non, le "TOTAL" est demandé en bas de colonne, au niveau du "Total Général".
        // Cette logique est gérée plus bas après la boucle.

        // Colonne G: Prix Normal Total (Moved here)
        const basePrice = getProductBasePrice(line.productId);
        const normalTotal = basePrice * line.quantity;
        totalNormalAmount += normalTotal;

        const cellNormalTotal = row.getCell(7);
        cellNormalTotal.value = normalTotal;
        cellNormalTotal.numFmt = '#,##0';
        cellNormalTotal.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        cellNormalTotal.alignment = { vertical: 'middle', horizontal: 'center' };

        // Colonne H: Prix (Was G)
        const cellPrice = row.getCell(8);
        cellPrice.value = line.unitPrice;
        cellPrice.numFmt = '#,##0';
        cellPrice.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        cellPrice.alignment = { vertical: 'middle', horizontal: 'center' };

        // Remplissage conditionnel pour les colonnes fusionnées
        // S/c
        const cellSC = row.getCell(2);
        cellSC.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        if (lineIdx === 0) {
          cellSC.value = indexGroup;
          cellSC.alignment = { vertical: 'middle', horizontal: 'center' };
        }

        // Personnel
        const cellPers = row.getCell(3);
        cellPers.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        if (lineIdx === 0) {
          cellPers.value = getEmployeeName(group.employeeId);
          cellPers.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        }

        // Fonction
        const cellFunc = row.getCell(4);
        cellFunc.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        if (lineIdx === 0) {
          cellFunc.value = getEmployeeRole(group.employeeId);
          cellFunc.alignment = { vertical: 'middle', horizontal: 'center' };
        }

        // Total (Column I - Was H)
        const cellTotal = row.getCell(9);
        cellTotal.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        if (lineIdx === 0) {
          cellTotal.value = group.total;
          cellTotal.numFmt = '#,##0';
          cellTotal.font = { bold: true };
          cellTotal.alignment = { vertical: 'middle', horizontal: 'center' };
        }

        currentRowIdx++;
      });

      // Fusionner verticalement si plusieurs lignes
      if (totalLines > 1) {
        worksheet.mergeCells(`B${startRow}:B${currentRowIdx - 1}`);
        worksheet.mergeCells(`C${startRow}:C${currentRowIdx - 1}`);
        worksheet.mergeCells(`D${startRow}:D${currentRowIdx - 1}`);
        worksheet.mergeCells(`I${startRow}:I${currentRowIdx - 1}`);
        // Colonne G (Normal Total) n'est pas fusionnée
        // Colonne H (Prix réduit) n'est pas fusionnée
      }

      indexGroup++;
    });

    // --- 4. Total Général ---
    const totalLabelRow = currentRowIdx;

    // Fusion et affichage pour TOTAL NORMAL (Colonnes F et G)
    worksheet.mergeCells(`F${totalLabelRow}:G${totalLabelRow}`);
    const cellTotalNormal = worksheet.getCell(`F${totalLabelRow}`);
    const formattedNormal = totalNormalAmount.toLocaleString("fr-FR");
    cellTotalNormal.value = `TOTAL NORMAL : ${formattedNormal} FCFA`;
    cellTotalNormal.font = { bold: true };
    cellTotalNormal.alignment = { vertical: 'middle', horizontal: 'center' };
    cellTotalNormal.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

    // Fusion et affichage pour TOTAL RÉDUIT (Colonnes H et I)
    worksheet.mergeCells(`H${totalLabelRow}:I${totalLabelRow}`);
    const cellTotalReduit = worksheet.getCell(`H${totalLabelRow}`);
    const formattedReduit = totalAmount.toLocaleString("fr-FR");
    cellTotalReduit.value = `TOTAL RÉDUIT : ${formattedReduit} FCFA`;
    cellTotalReduit.font = { bold: true };
    cellTotalReduit.alignment = { vertical: 'middle', horizontal: 'center' };
    cellTotalReduit.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };


    // Generate Buffer
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    saveAs(blob, `VENTES_PERSONNELS_${month}_${year}.xlsx`);
  };

  const handleExportPdf = () => {
    if (!employeeGroups.length) return;

    const doc = new jsPDF();
    const date = new Date();
    const month = new Intl.DateTimeFormat("fr-FR", { month: "long" }).format(date).toUpperCase();
    const year = date.getFullYear();

    // Helper pour formater avec des espaces simples
    const formatCurrency = (val: number) => {
      return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    };

    // Titre
    doc.setFontSize(14);
    doc.setTextColor(0, 128, 0); // Vert
    doc.text(`VENTE AUX PERSONNELS GVMA MOIS DE ${month} ${year}`, 105, 20, { align: "center" });
    doc.setDrawColor(0, 128, 0);
    doc.line(40, 22, 170, 22);

    const headers = [
      "S/C",
      "Personnel",
      "Fonction",
      "Produit",
      "Quantité",
      "Prix (FCFA)",
      "Total (FCFA)",
    ];

    const body: any[][] = [];

    employeeGroups.forEach((group, groupIndex) => {
      const rowCount = group.lines.length;

      group.lines.forEach((line, lineIndex) => {
        const row = [
          // S/C
          lineIndex === 0 ? { content: groupIndex + 1, rowSpan: rowCount, styles: { valign: 'middle', halign: 'center' } } : "",
          // Personnel
          lineIndex === 0 ? { content: getEmployeeName(group.employeeId), rowSpan: rowCount, styles: { valign: 'middle', halign: 'left' } } : "",
          // Fonction
          lineIndex === 0 ? { content: getEmployeeRole(group.employeeId), rowSpan: rowCount, styles: { valign: 'middle', halign: 'center' } } : "",
          // Produit
          getProductName(line.productId),
          // Quantité
          { content: line.quantity, styles: { halign: 'center' } },
          // Prix
          { content: formatCurrency(line.unitPrice), styles: { halign: 'right' } },
          // Total
          lineIndex === 0 ? { content: formatCurrency(group.total), rowSpan: rowCount, styles: { valign: 'middle', halign: 'center', fontStyle: 'bold' } } : ""
        ];

        // Remove empty strings that are covered by rowSpan to avoid cluttering the data array if the library requires it (though autoTable usually handles empty strings with rowSpan correctly)
        // Actually for autoTable, we usually keep them as empty strings or specific nulls if rowSpan is set on the previous cell.
        // We will keep the structure as is, but we must ensure we don't pass JUST mixed objects and strings randomly if strict typing is expected.
        // But autoTable 'body' accepts (string|number|{...})[].

        // However, for the cells UNDER a rowSpan, autoTable sometimes expects them to be practically ignored or valid cells.
        // The common pattern is: 
        // Row 1: [{rowSpan: 2, content: 'A'}, 'Data 1']
        // Row 2: ['Data 2'] (Skip the first column in definition? No, usually we provide the cell but it's hidden).
        // Let's rely on standard autoTable behavior where we provide the cell but it will be overwritten visually. 
        // BUT, to be safer, for the cells that are "spanned over", we literally just put null or empty string and the rowSpan handles the visual part.

        body.push(row);
      });
    });

    autoTable(doc, {
      startY: 30, // Juste après le titre
      head: [headers],
      body: body,
      theme: 'grid', // Quadrillage complet
      styles: {
        fontSize: 8,
        lineColor: [0, 0, 0], // Bordures noires
        lineWidth: 0.1,
        textColor: [0, 0, 0]
      },
      headStyles: {
        fillColor: [240, 240, 240],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        lineColor: [0, 0, 0],
        lineWidth: 0.1,
        halign: 'center',
        valign: 'middle'
      },
      columnStyles: {
        1: { halign: 'left' }, // Personnel aligné à gauche
        3: { halign: 'left' }  // Produit aligné à gauche
      },
      // Ensure borders are drawn even on empty cells if needed, but grid theme handles it.
    });

    const finalY = (doc as any).lastAutoTable.finalY || 30;

    // Total
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "bold");

    // Alignement correct du Total : 
    // On veut que le mot "TOTAL GENERAL :" soit à gauche de la valeur, et la valeur alignée sous la colonne Total ou à droite.
    // Page A4 width ~ 210mm. Marges par défaut ~14mm.
    // On va positionner le tout à droite vers 196mm.

    const formattedTotal = `${formatCurrency(totalAmount)} FCFA`;
    doc.text(`TOTAL GENERAL : ${formattedTotal}`, 196, finalY + 10, { align: "right" });

    doc.save(`VENTES_PERSONNELS_${month}_${year}.pdf`);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-primary/10 bg-card/80 p-5 shadow-lg backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold md:text-base">Récapitulatif des ventes</h2>
          <p className="text-xs text-muted-foreground">
            Vue consolidée des ventes enregistrées pour le personnel.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            disabled={!sales.length}
            className="border-green-600 text-green-700 hover:bg-green-50 hover:text-green-800"
          >
            Télécharger en Excel
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportPdf}
            disabled={!sales.length}
            className="border-green-600 text-green-700 hover:bg-green-50 hover:text-green-800"
          >
            Télécharger en PDF
          </Button>
        </div>
      </div>

      <ScrollArea className="h-[320px] rounded-xl border bg-background/60">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/60">
              <TableHead className="w-10 text-xs">S/C</TableHead>
              <TableHead className="text-xs">Personnel</TableHead>
              <TableHead className="text-xs">Fonction</TableHead>
              <TableHead className="text-xs">Produits</TableHead>
              <TableHead className="text-right text-xs">Quantité</TableHead>
              <TableHead className="text-right text-xs">Prix Normal x Qté</TableHead>
              <TableHead className="text-right text-xs">Prix réduit 25%</TableHead>
              <TableHead className="text-right text-xs">Total</TableHead>
              <TableHead className="text-right text-xs">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {employeeGroups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                  Aucune vente enregistrée pour le moment. Utilisez le formulaire ci-dessus pour ajouter une première ligne.
                </TableCell>
              </TableRow>
            ) : (
              employeeGroups.map((group, groupIndex) => {
                const rowSpan = group.lines.length;
                return group.lines.map((line, lineIndex) => (
                  <TableRow key={line.id} className="text-xs odd:bg-background even:bg-muted/40">
                    {lineIndex === 0 && (
                      <>
                        <TableCell rowSpan={rowSpan}>{groupIndex + 1}</TableCell>
                        <TableCell rowSpan={rowSpan}>{getEmployeeName(group.employeeId)}</TableCell>
                        <TableCell rowSpan={rowSpan}>{getEmployeeRole(group.employeeId)}</TableCell>
                      </>
                    )}
                    <TableCell>{getProductName(line.productId)}</TableCell>
                    <TableCell className="text-right">{line.quantity}</TableCell>
                    <TableCell className="text-right">{(getProductBasePrice(line.productId) * line.quantity).toLocaleString("fr-FR")} FCFA</TableCell>
                    <TableCell className="text-right">{line.unitPrice.toLocaleString("fr-FR")} FCFA</TableCell>
                    {lineIndex === 0 && (
                      <TableCell rowSpan={rowSpan} className="text-right font-semibold">
                        {group.total.toLocaleString("fr-FR")} FCFA
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-[10px] text-destructive hover:text-destructive"
                        onClick={() => onCancelSale(line.id)}
                      >
                        Annuler
                      </Button>
                    </TableCell>
                  </TableRow>
                ));
              })
            )}
          </TableBody>
        </Table>
      </ScrollArea>

      <div className="flex items-center justify-end border-t border-dashed pt-3 text-xs">
        <span className="mr-2 font-medium">Total général :</span>
        <span className="font-semibold">{totalAmount.toLocaleString("fr-FR")} FCFA</span>
      </div>
    </div>
  );
};
