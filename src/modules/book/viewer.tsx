"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import Link from "next/link";
import { OperationForm } from "@/modules/properties/forms";
import { saveBook } from "./actions";
import { markerKinds, rotatePoint } from "./model";
type Option = { id: string; name: string; details?: string | null };
type Marker = {
  id: string;
  page: number;
  x: number;
  y: number;
  label: string;
  floor_label: string | null;
  kind: string;
  unit_id: string | null;
  reference_id: string | null;
};
export function BookViewer({
  id,
  mime,
  url,
  plan,
  editable,
  markers,
  units,
  assets,
}: {
  id: string;
  mime: string;
  url: string;
  plan: boolean;
  editable: boolean;
  markers: Marker[];
  units: Option[];
  assets: Option[];
}) {
  const [page, setPage] = useState(1),
    [pages, setPages] = useState(1),
    [zoom, setZoom] = useState(1),
    [rotation, rotate] = useState(0);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null),
    [placing, setPlacing] = useState(false),
    [chosen, select] = useState<Marker | null>(null);
  const [size, setSize] = useState({ width: 680, height: 480 }),
    [image, setImage] = useState(""),
    [text, setText] = useState(""),
    [cells, setCells] = useState<string[][]>([]);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null),
    [notice, notify] = useState("Cargando documento…");
  const canvas = useRef<HTMLCanvasElement>(null),
    viewer = useRef<HTMLDivElement>(null),
    viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  useEffect(() => {
    const cancel = new AbortController();
    let task: ReturnType<typeof import("pdfjs-dist").getDocument> | undefined;
    let blob = "";
    async function load() {
      const response = await fetch(url, {
        signal: cancel.signal,
        cache: "no-store",
      });
      if (
        !response.ok ||
        response.headers.get("content-type")?.includes("text/html")
      )
        throw Error("Archivo no disponible.");
      const bytes = await response.arrayBuffer();
      if (cancel.signal.aborted) return;
      if (mime === "application/pdf") {
        const lib = await import("pdfjs-dist");
        lib.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        task = lib.getDocument({ data: bytes });
        const file = await task.promise;
        if (!cancel.signal.aborted) {
          setPdf(file);
          setPages(file.numPages);
        }
      } else if (mime.startsWith("image/")) {
        blob = URL.createObjectURL(new Blob([bytes], { type: mime }));
        setImage(blob);
      } else if (mime.includes("wordprocessingml")) {
        const { extractRawText } = await import("mammoth");
        const result = await extractRawText({ arrayBuffer: bytes });
        if (!cancel.signal.aborted)
          setText(result.value.slice(0, 50000) || "Documento sin texto.");
      } else {
        const lib = await import("xlsx");
        const workbook = lib.read(bytes, { sheetRows: 41, sheets: 0 });
        const grid = lib.utils.sheet_to_json<unknown[]>(
          workbook.Sheets[workbook.SheetNames[0]],
          { header: 1, raw: false, defval: "" },
        );
        if (!cancel.signal.aborted)
          setCells(
            grid.slice(0, 40).map((row) => row.slice(0, 16).map(String)),
          );
      }
      if (!cancel.signal.aborted) notify("");
    }
    void load().catch(() => {
      if (!cancel.signal.aborted)
        notify(
          "No se pudo cargar la vista previa. Podés descargar el archivo.",
        );
    });
    return () => {
      cancel.abort();
      void task?.destroy();
      if (blob) URL.revokeObjectURL(blob);
    };
  }, [url, mime]);
  useEffect(() => {
    if (!pdf) return;
    let active = true;
    let render:
      | ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]>
      | undefined;
    async function paint() {
      const item = await pdf!.getPage(page);
      const natural = item.getViewport({ scale: 1 });
      const scale = 680 / natural.width;
      const visual = item.getViewport({ scale });
      const target = canvas.current;
      if (!active || !target) return;
      setSize({ width: visual.width, height: visual.height });
      const quality = Math.min(window.devicePixelRatio * zoom, 3);
      target.width = Math.ceil(visual.width * quality);
      target.height = Math.ceil(visual.height * quality);
      render = item.render({
        canvas: target,
        viewport: visual,
        transform: [quality, 0, 0, quality, 0, 0],
      });
      await render.promise;
    }
    void paint().catch(() => {
      if (active) notify("No se pudo renderizar esta página.");
    });
    return () => {
      active = false;
      render?.cancel();
    };
  }, [pdf, page, zoom]);
  const visual = mime === "application/pdf" || mime.startsWith("image/");
  const sideways = rotation % 180 !== 0;
  const moved = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !viewport.current) return;
    const current = drag.current;
    viewport.current.scrollLeft = current.left + current.x - event.clientX;
    viewport.current.scrollTop = current.top + current.y - event.clientY;
  };
  function go(value: number) {
    setPage(value);
    select(null);
    setPoint(null);
  }
  const floors = Array.from(
    new Map(
      markers
        .filter((marker) => marker.floor_label)
        .map((marker) => [marker.floor_label!, marker.page]),
    ),
  );
  return (
    <div ref={viewer} className="book-viewer">
      {visual && (
        <div className="book-toolbar" aria-label="Controles del visor">
          <button
            type="button"
            className="outline"
            aria-label="Alejar"
            onClick={() => setZoom((value) => Math.max(0.5, value - 0.25))}
          >
            −
          </button>
          <output>{Math.round(zoom * 100)} %</output>
          <button
            type="button"
            className="outline"
            aria-label="Acercar"
            onClick={() => setZoom((value) => Math.min(4, value + 0.25))}
          >
            +
          </button>
          <button
            type="button"
            className="outline"
            onClick={() => rotate((value) => (value + 90) % 360)}
          >
            Rotar
          </button>
          <button
            type="button"
            className="outline"
            onClick={() => {
              const action = document.fullscreenElement
                ? document.exitFullscreen()
                : viewer.current?.requestFullscreen();
              void action?.catch(() =>
                notify("Pantalla completa no disponible."),
              );
            }}
          >
            Pantalla completa
          </button>
          {pages > 1 && (
            <>
              <button
                type="button"
                className="outline"
                disabled={page === 1}
                onClick={() => go(page - 1)}
              >
                Anterior
              </button>
              <label>
                Página{" "}
                <select
                  value={page}
                  onChange={(e) => go(Number(e.target.value))}
                >
                  {Array.from({ length: pages }, (_, i) => (
                    <option key={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="outline"
                disabled={page === pages}
                onClick={() => go(page + 1)}
              >
                Siguiente
              </button>
            </>
          )}
          {plan && floors.length > 0 && (
            <label>
              Planta{" "}
              <select value="" onChange={(e) => go(Number(e.target.value))}>
                <option value="" disabled>
                  Elegir
                </option>
                {floors.map(([label, num]) => (
                  <option key={label} value={num}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {plan && editable && (
            <button
              type="button"
              className="outline"
              aria-pressed={placing}
              onClick={() => {
                setPlacing(!placing);
                setPoint(null);
              }}
            >
              {placing ? "Cancelar marcador" : "Agregar marcador"}
            </button>
          )}
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      {visual && (
        <div
          ref={viewport}
          tabIndex={0}
          aria-label="Área desplazable del plano"
          className="book-viewport"
          onPointerDown={(e) => {
            if (
              placing ||
              e.pointerType !== "mouse" ||
              (e.target as HTMLElement).closest("button")
            )
              return;
            const target = e.currentTarget;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              left: target.scrollLeft,
              top: target.scrollTop,
            };
            target.setPointerCapture(e.pointerId);
          }}
          onPointerMove={moved}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          <div
            style={{
              position: "relative",
              width: (sideways ? size.height : size.width) * zoom,
              height: (sideways ? size.width : size.height) * zoom,
            }}
            onClick={(e) => {
              if (!placing) return;
              const bounds = e.currentTarget.getBoundingClientRect();
              const coords = rotatePoint(
                (e.clientX - bounds.left) / bounds.width,
                (e.clientY - bounds.top) / bounds.height,
                (360 - rotation) % 360,
              );
              setPoint({
                x: Math.max(0, Math.min(1, coords.x)),
                y: Math.max(0, Math.min(1, coords.y)),
              });
              setPlacing(false);
            }}
          >
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: size.width,
                height: size.height,
                transform: `translate(-50%,-50%) rotate(${rotation}deg) scale(${zoom})`,
              }}
            >
              {mime === "application/pdf" ? (
                <canvas
                  ref={canvas}
                  style={{ width: "100%", height: "100%" }}
                  aria-label={"Página " + page}
                />
              ) : (
                image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image}
                    alt="Vista previa del documento"
                    draggable={false}
                    style={{ width: "100%", height: "100%" }}
                    onLoad={(e) => {
                      const { naturalWidth, naturalHeight } = e.currentTarget;
                      setSize({
                        width: 680,
                        height: (680 * naturalHeight) / naturalWidth,
                      });
                    }}
                  />
                )
              )}
            </div>
            {plan &&
              markers
                .filter((marker) => marker.page === page)
                .map((marker) => {
                  const pos = rotatePoint(marker.x, marker.y, rotation);
                  return (
                    <button
                      type="button"
                      className="book-pin"
                      style={{
                        left: pos.x * 100 + "%",
                        top: pos.y * 100 + "%",
                      }}
                      key={marker.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        select(marker);
                      }}
                      aria-label={marker.label}
                    >
                      ●
                    </button>
                  );
                })}
          </div>
        </div>
      )}
      {text && <pre className="book-text">{text}</pre>}
      {!!cells.length && (
        <div className="property-table">
          <p>Primera hoja · hasta 40 filas y 16 columnas</p>
          <table>
            <tbody>
              {cells.map((row, i) => (
                <tr key={i}>
                  {row.map((value, j) => (
                    <td key={j}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {chosen && (
        <section className="property-section">
          <h3>{chosen.label}</h3>
          <p>
            {markerKinds[chosen.kind as keyof typeof markerKinds]}{" "}
            {chosen.floor_label && "· " + chosen.floor_label}
          </p>
          {chosen.unit_id &&
            units.some((unit) => unit.id === chosen.unit_id) && (
              <Link href={"/dashboard/propiedades/unidades/" + chosen.unit_id}>
                Ver ficha de{" "}
                {units.find((unit) => unit.id === chosen.unit_id)?.name}
              </Link>
            )}
          {chosen.reference_id &&
            assets
              .filter((asset) => asset.id === chosen.reference_id)
              .map((asset) => (
                <dl key={asset.id}>
                  <dt>{asset.name}</dt>
                  <dd>{asset.details}</dd>
                  <dd>
                    <Link href={"/dashboard/mantenimiento/activo/" + asset.id}>
                      Abrir inventario del activo
                    </Link>
                  </dd>
                </dl>
              ))}
          {editable && (
            <OperationForm
              action={saveBook}
              hidden={{ operation: "remove-marker", id: chosen.id }}
              submit="Quitar marcador"
              outline
            />
          )}
        </section>
      )}
      {point && (
        <section className="property-section">
          <h3>Marcador en página {page}</h3>
          <OperationForm
            action={saveBook}
            hidden={{
              operation: "marker",
              id,
              page: String(page),
              x: String(point.x),
              y: String(point.y),
            }}
            submit="Guardar marcador"
          >
            <div className="property-fields">
              <label>
                Nombre
                <input name="label" required maxLength={120} />
              </label>
              <label>
                Planta
                <input name="floor_label" maxLength={100} />
              </label>
              <label>
                Tipo
                <select name="kind">
                  {Object.entries(markerKinds).map(([key, label]) => (
                    <option value={key} key={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Unidad
                <select name="unit_id">
                  <option value="">Sin asociación</option>
                  {units.map((unit) => (
                    <option value={unit.id} key={unit.id}>
                      {unit.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Activo
                <select name="reference_id">
                  <option value="">Sin asociación</option>
                  {assets.map((asset) => (
                    <option value={asset.id} key={asset.id}>
                      {asset.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </OperationForm>
        </section>
      )}
    </div>
  );
}
