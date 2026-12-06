/**
 * Lazy React-to-Print Utility
 * Nota: react-to-print v3+ utiliza Hooks (useReactToPrint) que deben
 * declararse al nivel superior de los componentes.
 */

export async function loadReactToPrint() {
  return import("react-to-print");
}
