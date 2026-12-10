export function isScrollRevealVisible(
  itemTop: number,
  itemHeight: number,
  scrollOffset: number,
  viewportHeight: number,
) {
  if (itemHeight <= 0 || viewportHeight <= 0) return false

  return itemTop < scrollOffset + viewportHeight && itemTop + itemHeight > scrollOffset
}