/**
 * Fondo estilo iOS: gris agrupado (systemGroupedBackground) con una luz
 * superior muy sutil. Sin blobs ni animaciones para que los componentes
 * blancos (bg-card) ganen contraste y la app se sienta nativa.
 */
export default function IOSBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {/* Base: iOS systemGroupedBackground */}
      <div className="absolute inset-0 bg-background" />

      {/* Luz superior: el brillo tenue de las vistas agrupadas de iOS */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 70% at 50% -15%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0.22) 40%, rgba(255,255,255,0) 68%)",
        }}
      />

      {/* Profundidad casi imperceptible en la parte inferior */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0) 62%, rgba(0,0,0,0.025) 100%)",
        }}
      />
    </div>
  );
}
