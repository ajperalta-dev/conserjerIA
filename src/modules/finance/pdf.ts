/** Minimal text PDF using WinAnsi Helvetica. Only explicit report strings are encoded. */
export function textPdf(lines: string[]): Uint8Array {
  const clean = (value: string) =>
    Array.from(value)
      .map((char) => (char.charCodeAt(0) <= 255 ? char : "-"))
      .join("");
  const escaped = (value: string) =>
    clean(value)
      .replace(/([\\()])/g, "\\$1")
      .replace(/[\r\n]/g, " ");
  const wrapped = lines.flatMap((line) => line.match(/.{1,105}/g) ?? [""]);
  const pages = Array.from(
    { length: Math.max(1, Math.ceil(wrapped.length / 48)) },
    (_, i) => wrapped.slice(i * 48, (i + 1) * 48),
  );
  const objects: string[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  const pageIds: number[] = [];
  pages.forEach((page) => {
    const pageId = objects.length + 1,
      contentId = pageId + 1;
    pageIds.push(pageId);
    const content =
      "BT /F1 10 Tf 40 800 Td 15 TL\n" +
      page
        .map((line, i) => (i ? "T* " : "") + "(" + escaped(line) + ") Tj")
        .join("\n") +
      "\nET";
    objects.push(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents " +
        contentId +
        " 0 R >>",
    );
    objects.push(
      "<< /Length " +
        Buffer.byteLength(content, "latin1") +
        " >>\nstream\n" +
        content +
        "\nendstream",
    );
  });
  objects[1] =
    "<< /Type /Pages /Kids [" +
    pageIds.map((id) => id + " 0 R").join(" ") +
    "] /Count " +
    pages.length +
    " >>";
  let data = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, i) => {
    offsets.push(Buffer.byteLength(data, "latin1"));
    data += i + 1 + " 0 obj\n" + object + "\nendobj\n";
  });
  const xref = Buffer.byteLength(data, "latin1");
  data +=
    "xref\n0 " +
    (objects.length + 1) +
    "\n0000000000 65535 f \n" +
    offsets
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("");
  data +=
    "trailer\n<< /Size " +
    (objects.length + 1) +
    " /Root 1 0 R >>\nstartxref\n" +
    xref +
    "\n%%EOF";
  return Buffer.from(data, "latin1");
}
