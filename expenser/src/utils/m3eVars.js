// @m3e/web buttons have separate colour variables for rest / hover / focus / pressed (and selected).
// Setting only the rest colour leaves the other states on library defaults - dark text on a dark fill.
// These helpers set every state to the same colour.
const STATES = ['', 'hover-', 'focus-', 'pressed-'];

/** Label + icon colour for a button in every state. */
export function m3eContent(color) {
  const vars = {};
  STATES.forEach((s) => {
    vars[`--m3e-button-${s}label-text-color`] = color;
    vars[`--m3e-button-${s}icon-color`] = color;
  });
  return vars;
}

/** Same, for the *selected* state of a toggle button, plus its container. */
export function m3eSelected(container, on) {
  const vars = { '--m3e-button-selected-container-color': container };
  ['', 'hover-', 'focus-', 'pressed-'].forEach((s) => {
    vars[`--m3e-button-${s}selected-label-text-color`] = on;
    vars[`--m3e-button-${s}selected-icon-color`] = on;
  });
  return vars;
}
