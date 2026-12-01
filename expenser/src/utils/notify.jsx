import toast from 'react-hot-toast';
import Icon from '../components/ui/Icon';

// Toasts in four variants. Colours come from the theme roles, so they follow light/dark mode and the accent.
//
// Use sparingly - only when the result is NOT already visible on screen:
//   error    - something failed and the user must know
//   warning  - an action was blocked or partly done (category in use, rows skipped)
//   success  - a change with no visible sign (password changed, data imported)
//   info     - a short neutral hint
// Never toast for saves, edits or deletes (the list updating is the feedback) or for file downloads.
// Keep messages to one short sentence. They disappear on their own after 2-4 seconds, or on tap.
const VARIANTS = {
  success: { icon: 'check_circle', box: 'bg-income-container text-on-income-container', glyph: 'text-income', role: 'status' },
  error: { icon: 'error', box: 'bg-error-container text-on-error-container', glyph: 'text-error', role: 'alert' },
  warning: { icon: 'warning', box: 'bg-warning-container text-on-warning-container', glyph: 'text-warning', role: 'alert' },
  info: { icon: 'info', box: 'bg-secondary-container text-on-secondary-container', glyph: 'text-secondary', role: 'status' },
};

// How long each variant stays (ms): long enough to read one sentence, short enough not to linger.
const DURATION = { success: 2200, info: 2800, warning: 3600, error: 4200 };

function ToastCard({ toastState, variant, message }) {
  const v = VARIANTS[variant];
  return (
    <div
      role={v.role}
      onClick={() => toast.dismiss(toastState.id)}
      className={`pointer-events-auto flex w-max max-w-[min(92vw,22rem)] cursor-pointer items-center gap-2.5 rounded-2xl py-2.5 pl-3.5 pr-4 text-body-md shadow-elev-3 ${v.box} ${
        toastState.visible ? 'animate-toast-in' : 'animate-toast-out'
      }`}
    >
      <Icon name={v.icon} size={20} className={`shrink-0 ${v.glyph}`} />
      <p className="wrap-any min-w-0 flex-1">{message}</p>
    </div>
  );
}

function show(variant, message, { id, duration } = {}) {
  if (!message) return undefined;
  const toastId = id ?? `${variant}:${message}`; // same message never stacks twice
  toast.dismiss(); // one snackbar at a time
  return toast.custom((state) => <ToastCard toastState={state} variant={variant} message={message} />, {
    id: toastId,
    duration: duration ?? DURATION[variant],
  });
}

export const notify = {
  success: (message, opts) => show('success', message, opts),
  error: (message, opts) => show('error', message, opts),
  warning: (message, opts) => show('warning', message, opts),
  info: (message, opts) => show('info', message, opts),
};
