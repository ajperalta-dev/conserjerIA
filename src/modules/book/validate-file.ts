import { unzipSync } from "fflate";
import { fileTypes } from "./model";
export async function validateBookFile(value: FormDataEntryValue | null) {
  if (
    !(value instanceof File) ||
    value.size < 4 ||
    value.size > 10 * 1024 * 1024
  )
    throw Error("Elegí un archivo de hasta 10 MB.");
  const ext = value.name.split(".").pop()?.toLowerCase();
  if (!ext || !Object.hasOwn(fileTypes, ext))
    throw Error("Formato no admitido.");
  const bytes = new Uint8Array(await value.arrayBuffer());
  const starts = (signature: number[]) =>
    signature.every((item, index) => bytes[index] === item);
  let valid = false;
  if (ext === "pdf") valid = starts([37, 80, 68, 70, 45]);
  if (ext === "png") valid = starts([137, 80, 78, 71, 13, 10, 26, 10]);
  if (ext === "jpeg" || ext === "jpg") valid = starts([255, 216, 255]);
  if ((ext === "docx" || ext === "xlsx") && starts([80, 75, 3, 4])) {
    const target = ext === "docx" ? "word/document.xml" : "xl/workbook.xml";
    let total = 0;
    const entries = unzipSync(bytes, {
      filter(entry) {
        total += entry.originalSize;
        if (total > 48 * 1024 * 1024)
          throw Error(
            "El archivo de Office supera el límite de contenido descomprimido.",
          );
        return entry.name === target || entry.name === "[Content_Types].xml";
      },
    });
    valid = Boolean(
      entries[target]?.length && entries["[Content_Types].xml"]?.length,
    );
  }
  if (!valid)
    throw Error("El contenido no coincide con la extensión del archivo.");
  return {
    bytes,
    mime: fileTypes[ext as keyof typeof fileTypes],
    name: value.name.replace(/[\r\n]/g, " ").slice(0, 160),
  };
}
