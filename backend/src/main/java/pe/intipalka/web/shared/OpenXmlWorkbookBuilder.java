package pe.intipalka.web.shared;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Constructor OpenXML (.xlsx) ligero sin dependencias externas para generar libros de cálculo ZIP/XML.
 */
public final class OpenXmlWorkbookBuilder {

    private OpenXmlWorkbookBuilder() {}

    public static byte[] buildWorkbookZip(String sheet1Xml, String sheet2Xml, String sheet3Xml) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {
            agregarEntradaZip(zip, "[Content_Types].xml", xmlContentTypes());
            agregarEntradaZip(zip, "_rels/.rels", xmlRootRels());
            agregarEntradaZip(zip, "xl/workbook.xml", xmlWorkbook());
            agregarEntradaZip(zip, "xl/_rels/workbook.xml.rels", xmlWorkbookRels());
            agregarEntradaZip(zip, "xl/styles.xml", xmlStyles());
            agregarEntradaZip(zip, "xl/worksheets/sheet1.xml", sheet1Xml);
            agregarEntradaZip(zip, "xl/worksheets/sheet2.xml", sheet2Xml);
            agregarEntradaZip(zip, "xl/worksheets/sheet3.xml", sheet3Xml);
        }
        return baos.toByteArray();
    }

    private static void agregarEntradaZip(ZipOutputStream zip, String nombre, String contenidoXml) throws IOException {
        ZipEntry entry = new ZipEntry(nombre);
        zip.putNextEntry(entry);
        zip.write(contenidoXml.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    public static String escaparXml(String str) {
        if (str == null) return "";
        return str.replace("&", "&amp;")
                  .replace("<", "&lt;")
                  .replace(">", "&gt;")
                  .replace("\"", "&quot;")
                  .replace("'", "&apos;");
    }

    private static String xmlContentTypes() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                  <Default Extension="xml" ContentType="application/xml"/>
                  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
                  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
                  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                </Types>
                """.stripIndent().trim();
    }

    private static String xmlRootRels() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
                </Relationships>
                """.stripIndent().trim();
    }

    private static String xmlWorkbook() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                          xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
                  <sheets>
                    <sheet name="1_Resumen_Estadisticas" sheetId="1" r:id="rId1"/>
                    <sheet name="2_Ranking_Platos" sheetId="2" r:id="rId2"/>
                    <sheet name="3_Historial_Pedidos" sheetId="3" r:id="rId3"/>
                  </sheets>
                </workbook>
                """.stripIndent().trim();
    }

    private static String xmlWorkbookRels() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
                  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
                  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
                  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
                </Relationships>
                """.stripIndent().trim();
    }

    private static String xmlStyles() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
                  <numFmts count="2">
                    <numFmt numFmtId="164" formatCode="&quot;S/ &quot;#,##0.00"/>
                    <numFmt numFmtId="165" formatCode="#,##0"/>
                  </numFmts>
                  <fonts count="4">
                    <font><sz val="10"/><color rgb="FF2B1619"/><name val="Calibri"/></font>
                    <font><b/><sz val="12"/><color rgb="FFFDF8F2"/><name val="Calibri"/></font>
                    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
                    <font><b/><sz val="10"/><color rgb="FF580F1B"/><name val="Calibri"/></font>
                  </fonts>
                  <fills count="5">
                    <fill><patternFill patternType="none"/></fill>
                    <fill><patternFill patternType="gray125"/></fill>
                    <fill><patternFill patternType="solid"><fgColor rgb="FF580F1B"/></patternFill></fill>
                    <fill><patternFill patternType="solid"><fgColor rgb="FF85182A"/></patternFill></fill>
                    <fill><patternFill patternType="solid"><fgColor rgb="FFFAF3E8"/></patternFill></fill>
                  </fills>
                  <borders count="2">
                    <border><left/><right/><top/><bottom/><diagonal/></border>
                    <border>
                      <left style="thin"><color rgb="FFD8C8B8"/></left>
                      <right style="thin"><color rgb="FFD8C8B8"/></right>
                      <top style="thin"><color rgb="FFD8C8B8"/></top>
                      <bottom style="thin"><color rgb="FFD8C8B8"/></bottom>
                      <diagonal/>
                    </border>
                  </borders>
                  <cellStyleXfs count="1">
                    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
                  </cellStyleXfs>
                  <cellXfs count="8">
                    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
                    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
                    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
                    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
                    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
                    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/>
                    <xf numFmtId="164" fontId="3" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
                    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
                  </cellXfs>
                </styleSheet>
                """.stripIndent().trim();
    }

    public static final class SheetBuilder {
        private final double[] widths;
        private final List<RowBuilder> rows = new ArrayList<>();

        public SheetBuilder(double[] widths) {
            this.widths = widths;
        }

        public RowBuilder addRow() {
            RowBuilder rb = new RowBuilder(rows.size() + 1);
            rows.add(rb);
            return rb;
        }

        public void addEmptyRow() {
            addRow();
        }

        public String buildXml() {
            StringBuilder sb = new StringBuilder();
            sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>");
            sb.append("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">");
            sb.append("<sheetPr><pageSetUpPr fitToPage=\"1\"/></sheetPr>");
            sb.append("<cols>");
            for (int i = 0; i < widths.length; i++) {
                int colIdx = i + 1;
                sb.append("<col min=\"").append(colIdx).append("\" max=\"").append(colIdx)
                  .append("\" width=\"").append(widths[i]).append("\" customWidth=\"1\"/>");
            }
            sb.append("</cols>");
            sb.append("<sheetData>");
            for (RowBuilder r : rows) {
                sb.append(r.toXml());
            }
            sb.append("</sheetData>");
            sb.append("<pageSetup orientation=\"landscape\" fitToWidth=\"1\" fitToHeight=\"0\"/>");
            sb.append("</worksheet>");
            return sb.toString();
        }
    }

    public static final class RowBuilder {
        private final int rowNum;
        private final List<String> cellsXml = new ArrayList<>();

        RowBuilder(int rowNum) {
            this.rowNum = rowNum;
        }

        public RowBuilder text(String value, int styleIdx) {
            String ref = colName(cellsXml.size()) + rowNum;
            cellsXml.add("<c r=\"" + ref + "\" s=\"" + styleIdx + "\" t=\"inlineStr\"><is><t>"
                    + escaparXml(value) + "</t></is></c>");
            return this;
        }

        public RowBuilder currency(BigDecimal value, int styleIdx) {
            String ref = colName(cellsXml.size()) + rowNum;
            BigDecimal safe = value != null ? value.setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO;
            cellsXml.add("<c r=\"" + ref + "\" s=\"" + styleIdx + "\"><v>" + safe.toPlainString() + "</v></c>");
            return this;
        }

        public RowBuilder integer(long value, int styleIdx) {
            String ref = colName(cellsXml.size()) + rowNum;
            cellsXml.add("<c r=\"" + ref + "\" s=\"" + styleIdx + "\"><v>" + value + "</v></c>");
            return this;
        }

        String toXml() {
            StringBuilder sb = new StringBuilder("<row r=\"").append(rowNum).append("\">");
            for (String c : cellsXml) sb.append(c);
            sb.append("</row>");
            return sb.toString();
        }

        private static String colName(int zeroBasedIdx) {
            StringBuilder col = new StringBuilder();
            int n = zeroBasedIdx;
            while (n >= 0) {
                col.insert(0, (char) ('A' + (n % 26)));
                n = (n / 26) - 1;
            }
            return col.toString();
        }
    }
}
