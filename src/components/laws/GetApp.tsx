import Image from "next/image";
import { AppStoreBadge } from "../AppStoreBadge";
import { Teco } from "../Teco";

/**
 * What the iPhone app adds to the free pages. Shown under an article and on the index of laws.
 * Spanish only: the law pages exist in Spanish.
 */
export function GetApp({ place, title, lead }: { place: string; title: string; lead: string }) {
  return (
    <aside
      aria-label="LeyMX para iPhone"
      className="grain relative overflow-hidden rounded-2xl bg-[var(--ink-900)] text-[#eef1f5]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(80% 90% at 100% 0%, rgba(201,162,75,0.2), transparent 60%)" }}
      />
      <div className="relative grid gap-8 p-7 sm:p-10 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <div className="flex items-center gap-3">
            <Teco className="size-11 shrink-0" />
            <h2 className="font-display text-[1.55rem] leading-tight text-white text-balance">{title}</h2>
          </div>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[#c2ccd8]">{lead}</p>
          <dl className="mt-6 grid max-w-xl gap-x-8 gap-y-4 text-[14px] sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-white">Asistente que cita</dt>
              <dd className="mt-1 leading-relaxed text-[#a9b5c3]">
                Pregunta con tus palabras y responde señalando el artículo exacto.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-white">Sin conexión</dt>
              <dd className="mt-1 leading-relaxed text-[#a9b5c3]">
                Leyes y búsqueda viven en el iPhone: sirven en el juzgado y en el metro.
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-semibold text-white">Todo en el dispositivo</dt>
              <dd className="mt-1 leading-relaxed text-[#a9b5c3]">
                Sin cuenta. Lo que buscas y lo que preguntas no sale de tu iPhone.
              </dd>
            </div>
          </dl>
          <div className="mt-7 md:hidden">
            <AppStoreBadge place={`${place}-insignia`} />
          </div>
        </div>
        <div className="hidden flex-col items-center gap-4 md:flex">
          <div className="rounded-xl bg-white p-2.5">
            <Image src="/app/qr-es.svg" alt="Código QR de LeyMX en el App Store" width={132} height={132} unoptimized />
          </div>
          <p className="text-xs text-[#a9b5c3]">Escanéalo con tu iPhone</p>
          <AppStoreBadge place={`${place}-insignia`} height={44} />
        </div>
      </div>
      <p className="relative border-t border-white/10 px-7 py-3.5 text-xs leading-relaxed text-[#8a97a6] sm:px-10">
        El asistente necesita un iPhone con Apple Intelligence. Leyes y búsqueda funcionan en cualquier iPhone compatible.
      </p>
    </aside>
  );
}
