import { Uploader } from "@/components/Uploader";
import { SparkIcon } from "@/components/Icons";
import { TEMPLATES } from "@/lib/extraction/mockExtractor";

/** Palabras clave de los ficheros de prueba (demo-facturas, samples, pruebas-manuales). */
const KEYS = TEMPLATES.filter((t) => t.set !== "seed").map((t) => t.key);

export default function UploadPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Subir tickets y facturas</span>
          <h1>
            Hazle una foto al ticket. <span className="mark">Nuvora hace el resto.</span>
          </h1>
          <p className="sub">Tickets de compra, facturas de luz o del móvil, en PDF, foto o escaneo. Se leen, se comprueban y se clasifican en segundos.</p>
        </div>
      </div>

      <div className="upload-grid">
        <Uploader />

        <aside>
          <section className="card card-pad">
            <h2 style={{ marginBottom: 16 }}>Qué pasa al subir</h2>
            <ol className="how">
              <li>
                <span>
                  <b>Lectura</b>
                  <span>Comercio, fecha, productos con su precio, total, IVA y forma de pago.</span>
                </span>
              </li>
              <li>
                <span>
                  <b>Comprobación</b>
                  <span>Que los productos sumen el total: si te cobran de más, te avisa.</span>
                </span>
              </li>
              <li>
                <span>
                  <b>Duplicados</b>
                  <span>Detecta el mismo ticket subido dos veces o un cobro repetido.</span>
                </span>
              </li>
              <li>
                <span>
                  <b>Clasificación</b>
                  <span>Súper, restaurantes, transporte, hogar… y lo suma a tu presupuesto del mes.</span>
                </span>
              </li>
            </ol>
          </section>

          <div className="tip-card">
            <div className="t">
              <SparkIcon /> Modo de prueba
            </div>
            La lectura está simulada: reconoce los ficheros de ejemplo por una palabra de su nombre. Usa los de las carpetas <code>demo-facturas</code>,{" "}
            <code>samples</code> o <code>pruebas-manuales</code>:
            <div className="keys">
              {KEYS.map((k) => (
                <span key={k} className="key">
                  {k}
                </span>
              ))}
            </div>
            Cualquier otro fichero se lee como un ticket de ejemplo. Subir dos veces el mismo da un duplicado.
          </div>
        </aside>
      </div>
    </>
  );
}
