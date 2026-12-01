/** In-page loader for lazy pages: stays invisible unless loading takes longer than ~200 ms. */
export default function RouteFallback() {
  return (
    <div className="delayed-spinner flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite">
      <m3e-loading-indicator variant="contained" style={{ width: 56, height: 56 }} />
    </div>
  );
}
