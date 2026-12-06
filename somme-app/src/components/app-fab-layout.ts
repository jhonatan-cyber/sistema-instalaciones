export type AppFabCoordinates = { x: number; y: number }
export type AppFabStoredPosition = { x: number; y: number }

const APP_FAB_SIZE = 58
const APP_FAB_EDGE_MARGIN = 12
const APP_FAB_DEFAULT_RIGHT_MARGIN = 20

export function clampAppFabPosition(
  position: AppFabCoordinates,
  width: number,
  height: number,
  bottomOffset: number,
): AppFabCoordinates {
  const bounds = getBounds(width, height, bottomOffset)

  return {
    x: clamp(position.x, bounds.minX, bounds.maxX),
    y: clamp(position.y, bounds.minY, bounds.maxY),
  }
}

export function normalizeAppFabPosition(
  position: AppFabCoordinates,
  width: number,
  height: number,
  bottomOffset: number,
): AppFabStoredPosition {
  const bounds = getBounds(width, height, bottomOffset)
  const clampedPosition = clampAppFabPosition(position, width, height, bottomOffset)

  return {
    x: bounds.maxX === bounds.minX ? 0 : (clampedPosition.x - bounds.minX) / (bounds.maxX - bounds.minX),
    y: bounds.maxY === bounds.minY ? 0 : (clampedPosition.y - bounds.minY) / (bounds.maxY - bounds.minY),
  }
}

export function getAppFabPositionFromNormalized(
  position: AppFabStoredPosition,
  width: number,
  height: number,
  bottomOffset: number,
): AppFabCoordinates {
  const bounds = getBounds(width, height, bottomOffset)
  const normalizedX = clamp(position.x, 0, 1)
  const normalizedY = clamp(position.y, 0, 1)

  return {
    x: bounds.minX + normalizedX * (bounds.maxX - bounds.minX),
    y: bounds.minY + normalizedY * (bounds.maxY - bounds.minY),
  }
}

export function getDefaultAppFabPosition(width: number, height: number, bottomOffset: number): AppFabCoordinates {
  const bounds = getBounds(width, height, bottomOffset)

  return {
    x: clamp(width - APP_FAB_SIZE - APP_FAB_DEFAULT_RIGHT_MARGIN, bounds.minX, bounds.maxX),
    y: clamp(height - APP_FAB_SIZE - bottomOffset, bounds.minY, bounds.maxY),
  }
}

function getBounds(width: number, height: number, bottomOffset: number) {
  return {
    minX: APP_FAB_EDGE_MARGIN,
    maxX: Math.max(APP_FAB_EDGE_MARGIN, width - APP_FAB_SIZE - APP_FAB_EDGE_MARGIN),
    minY: APP_FAB_EDGE_MARGIN,
    maxY: Math.max(APP_FAB_EDGE_MARGIN, height - APP_FAB_SIZE - bottomOffset),
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}