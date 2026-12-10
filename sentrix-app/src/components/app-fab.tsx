import { useCallback, useEffect, useRef, useState } from "react"
import { SymbolView } from "expo-symbols"
import * as SecureStore from "expo-secure-store"
import {
  PanResponder,
  Platform,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { AppButton } from "./app-button"
import { getAppFabBottomOffset } from "./app-tab-bar-layout"
import {
  clampAppFabPosition,
  getAppFabPositionFromNormalized,
  getDefaultAppFabPosition,
  normalizeAppFabPosition,
  type AppFabCoordinates,
  type AppFabStoredPosition,
} from "./app-fab-layout"
import { useTheme, useThemeStyles } from "../theme-provider"

const APP_FAB_POSITION_KEY = "app-fab-position"

let storedPosition: AppFabStoredPosition | null | undefined
let storedPositionPromise: Promise<AppFabStoredPosition | null> | null = null
let storedPositionVersion = 0

export function AppFab({ accessibilityHint = "Arrastra para mover el botón; toca para continuar.", accessibilityLabel, style, ...props }: Omit<PressableProps, "children" | "style"> & {
  accessibilityLabel: string
  style?: StyleProp<ViewStyle>
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const bottomOffset = getAppFabBottomOffset(insets.bottom)
  const bottomOffsetRef = useRef(bottomOffset)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })
  const containerSizeRef = useRef(containerSize)
  const [savedPosition, setSavedPosition] = useState<AppFabStoredPosition | null>(null)
  const savedPositionRef = useRef(savedPosition)
  const [dragPosition, setDragPosition] = useState<AppFabCoordinates | null>(null)
  const dragPositionRef = useRef(dragPosition)
  const dragOriginRef = useRef<AppFabCoordinates | null>(null)
  const hasMovedRef = useRef(false)
  const [panHandlers, setPanHandlers] = useState<ReturnType<typeof PanResponder.create>["panHandlers"] | null>(null)

  useEffect(() => {
    bottomOffsetRef.current = bottomOffset
  }, [bottomOffset])

  useEffect(() => {
    let active = true

    void readStoredPosition().then((position) => {
      if (active && !hasMovedRef.current && position) {
        savedPositionRef.current = position
        setSavedPosition(position)
      }
    })

    return () => {
      active = false
    }
  }, [])

  const finishDrag = useCallback((dx: number, dy: number) => {
    const origin = dragOriginRef.current
    const { width, height } = containerSizeRef.current
    if (!origin || width <= 0 || height <= 0) return

    const finalPosition = clampAppFabPosition(
      { x: origin.x + dx, y: origin.y + dy },
      width,
      height,
      bottomOffsetRef.current,
    )
    const nextSavedPosition = normalizeAppFabPosition(
      finalPosition,
      width,
      height,
      bottomOffsetRef.current,
    )

    dragOriginRef.current = null
    dragPositionRef.current = null
    savedPositionRef.current = nextSavedPosition
    setDragPosition(null)
    setSavedPosition(nextSavedPosition)
    persistPosition(nextSavedPosition)
  }, [])

  useEffect(() => {
    const panResponder = PanResponder.create({
      onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
        containerSizeRef.current.width > 0 && containerSizeRef.current.height > 0 &&
        (Math.abs(dx) > 6 || Math.abs(dy) > 6),
      onPanResponderGrant: () => {
        const { width, height } = containerSizeRef.current
        if (width <= 0 || height <= 0) return

        const position = dragPositionRef.current ?? (savedPositionRef.current
          ? getAppFabPositionFromNormalized(savedPositionRef.current, width, height, bottomOffsetRef.current)
          : getDefaultAppFabPosition(width, height, bottomOffsetRef.current))
        dragOriginRef.current = position
        hasMovedRef.current = true
        dragPositionRef.current = position
        setDragPosition(position)
      },
      onPanResponderMove: (_event, { dx, dy }) => {
        const origin = dragOriginRef.current
        const { width, height } = containerSizeRef.current
        if (!origin || width <= 0 || height <= 0) return

        const position = clampAppFabPosition(
          { x: origin.x + dx, y: origin.y + dy },
          width,
          height,
          bottomOffsetRef.current,
        )
        dragPositionRef.current = position
        setDragPosition(position)
      },
      onPanResponderRelease: (_event, { dx, dy }) => finishDrag(dx, dy),
      onPanResponderTerminate: (_event, { dx, dy }) => finishDrag(dx, dy),
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
    })

    setPanHandlers(panResponder.panHandlers)
  }, [finishDrag])

  const position = containerSize.width > 0 && containerSize.height > 0
    ? dragPosition ?? (savedPosition
      ? getAppFabPositionFromNormalized(savedPosition, containerSize.width, containerSize.height, bottomOffset)
      : getDefaultAppFabPosition(containerSize.width, containerSize.height, bottomOffset))
    : null

  function handleContainerLayout({ nativeEvent: { layout } }: { nativeEvent: { layout: { width: number; height: number } } }) {
    const nextSize = { width: layout.width, height: layout.height }
    if (containerSizeRef.current.width === nextSize.width && containerSizeRef.current.height === nextSize.height) return

    containerSizeRef.current = nextSize
    setContainerSize(nextSize)
  }

  return (
    <>
      <AppButton
        {...props}
        {...panHandlers}
        accessibilityHint={accessibilityHint}
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.button,
          style,
          position ? { left: position.x, top: position.y } : { bottom: bottomOffset, right: 20 },
        ]}
      >
        <SymbolView
          name={{ ios: "plus", android: "add", web: "add" }}
          size={26}
          tintColor={colors.accentText}
        />
      </AppButton>
      <View onLayout={handleContainerLayout} pointerEvents="none" style={StyleSheet.absoluteFill} />
    </>
  )
}

async function readStoredPosition(): Promise<AppFabStoredPosition | null> {
  if (storedPosition !== undefined) return storedPosition
  if (storedPositionPromise) return storedPositionPromise

  const version = storedPositionVersion
  storedPositionPromise = (async () => {
    try {
      const value = Platform.OS === "web"
        ? globalThis.localStorage?.getItem(APP_FAB_POSITION_KEY) ?? null
        : await SecureStore.getItemAsync(APP_FAB_POSITION_KEY)
      const position = parseStoredPosition(value)
      if (version === storedPositionVersion) storedPosition = position
      return storedPosition ?? position
    } catch {
      if (version === storedPositionVersion) storedPosition = null
      return storedPosition ?? null
    }
  })()

  return storedPositionPromise
}

function persistPosition(position: AppFabStoredPosition) {
  storedPositionVersion += 1
  storedPosition = position
  storedPositionPromise = Promise.resolve(position)

  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(APP_FAB_POSITION_KEY, JSON.stringify(position))
    else void SecureStore.setItemAsync(APP_FAB_POSITION_KEY, JSON.stringify(position)).catch(() => undefined)
  } catch {
    return
  }
}

function parseStoredPosition(value: string | null): AppFabStoredPosition | null {
  if (!value) return null

  try {
    const parsed: unknown = JSON.parse(value)
    if (typeof parsed !== "object" || parsed === null || !("x" in parsed) || !("y" in parsed)) return null
    if (typeof parsed.x !== "number" || !Number.isFinite(parsed.x) || typeof parsed.y !== "number" || !Number.isFinite(parsed.y)) return null

    return { x: Math.min(1, Math.max(0, parsed.x)), y: Math.min(1, Math.max(0, parsed.y)) }
  } catch {
    return null
  }
}

function createStyles(_colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    button: {
      borderRadius: 9999,
      elevation: 8,
      height: 58,
      minHeight: 58,
      paddingHorizontal: 0,
      position: "absolute",
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.22,
      shadowRadius: 8,
      width: 58,
      zIndex: 20,
    },
  })
}