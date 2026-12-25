/**
 * Moves focus to an opened panel itself, so screen readers start with its title.
 * The default, its first button, would show that button's tooltip at once.
 */
export function focusPanel(event: Event) {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
}
