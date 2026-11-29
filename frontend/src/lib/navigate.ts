// Leaves the site for another one (iyzico's payment page). A function of its own so tests can
// replace it: jsdom cannot change window.location.
export function goTo(url: string): void {
  window.location.assign(url);
}
