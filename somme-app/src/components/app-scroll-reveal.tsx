import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import {
  Animated,
  Platform,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native"
import { isScrollRevealVisible } from "./app-scroll-reveal-layout"

type ScrollRevealItem = {
  groupId: symbol
  top: number
  height: number
  reveal: () => void
}

type ScrollRevealController = {
  setGroupTop: (groupId: symbol, top: number) => void
  removeGroup: (groupId: symbol) => void
  setItem: (itemId: symbol, item: ScrollRevealItem) => void
  removeItem: (itemId: symbol) => void
  setScrollOffset: (offset: number) => void
  setViewportHeight: (height: number) => void
}

const ScrollRevealContext = createContext<ScrollRevealController | null>(null)
const ScrollRevealGroupContext = createContext<symbol | null>(null)

export function AppScrollRevealScrollView({
  children,
  onLayout,
  onScroll,
  scrollEventThrottle = 16,
  ...props
}: ScrollViewProps) {
  const [controller] = useState(createScrollRevealController)

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    controller.setViewportHeight(event.nativeEvent.layout.height)
    onLayout?.(event)
  }, [controller, onLayout])

  const handleScroll = useCallback<NonNullable<ScrollViewProps["onScroll"]>>((event) => {
    controller.setScrollOffset(event.nativeEvent.contentOffset.y)
    onScroll?.(event)
  }, [controller, onScroll])

  return (
    <ScrollRevealContext.Provider value={controller}>
      <ScrollView
        {...props}
        onLayout={handleLayout}
        onScroll={handleScroll}
        scrollEventThrottle={scrollEventThrottle}
      >
        {children}
      </ScrollView>
    </ScrollRevealContext.Provider>
  )
}

export function AppScrollRevealGroup({
  children,
  style,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const controller = useContext(ScrollRevealContext)
  const [groupId] = useState(() => Symbol("scroll-reveal-group"))

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    controller?.setGroupTop(groupId, event.nativeEvent.layout.y)
  }, [controller, groupId])

  useEffect(() => () => controller?.removeGroup(groupId), [controller, groupId])

  return (
    <ScrollRevealGroupContext.Provider value={groupId}>
      <View onLayout={handleLayout} style={style}>
        {children}
      </View>
    </ScrollRevealGroupContext.Provider>
  )
}

export function AppScrollRevealItem({
  children,
  index = 0,
  style,
  visible,
}: {
  children: ReactNode
  index?: number
  style?: StyleProp<ViewStyle>
  visible?: boolean
}) {
  const controller = useContext(ScrollRevealContext)
  const groupId = useContext(ScrollRevealGroupContext)
  const [itemId] = useState(() => Symbol("scroll-reveal-item"))
  const [opacity] = useState(() => new Animated.Value(0))
  const [translateY] = useState(() => new Animated.Value(12))
  const layout = useRef({ top: 0, height: 0 })
  const hasRevealed = useRef(false)
  const nativeDriver = Platform.OS !== "web"

  const reveal = useCallback(() => {
    if (hasRevealed.current) return
    hasRevealed.current = true

    const delay = Math.min(Math.max(index, 0), 3) * 35
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: nativeDriver }),
        Animated.timing(translateY, { toValue: 0, duration: 260, useNativeDriver: nativeDriver }),
      ]),
    ]).start()
  }, [index, nativeDriver, opacity, translateY])

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    layout.current = {
      top: event.nativeEvent.layout.y,
      height: event.nativeEvent.layout.height,
    }
    if (controller && groupId) controller.setItem(itemId, { ...layout.current, groupId, reveal })
  }, [controller, groupId, itemId, reveal])

  useEffect(() => {
    if (!controller || !groupId) {
      if (visible ?? true) reveal()
      return
    }

    return () => controller.removeItem(itemId)
  }, [controller, groupId, itemId, reveal, visible])

  return (
    <Animated.View
      onLayout={handleLayout}
      style={[{ opacity, transform: [{ translateY }] }, style]}
    >
      {children}
    </Animated.View>
  )
}

function createScrollRevealController(): ScrollRevealController {
  const groupTops = new Map<symbol, number>()
  const items = new Map<symbol, ScrollRevealItem>()
  let scrollOffset = 0
  let viewportHeight = 0

  function revealVisibleItems() {
    if (viewportHeight <= 0) return

    for (const [itemId, item] of items) {
      const groupTop = groupTops.get(item.groupId)
      if (groupTop === undefined) continue

      if (isScrollRevealVisible(groupTop + item.top, item.height, scrollOffset, viewportHeight)) {
        items.delete(itemId)
        item.reveal()
      }
    }
  }

  return {
    setGroupTop(groupId, top) {
      groupTops.set(groupId, top)
      revealVisibleItems()
    },
    removeGroup(groupId) {
      groupTops.delete(groupId)
      for (const [itemId, item] of items) {
        if (item.groupId === groupId) items.delete(itemId)
      }
    },
    setItem(itemId, item) {
      items.set(itemId, item)
      revealVisibleItems()
    },
    removeItem(itemId) {
      items.delete(itemId)
    },
    setScrollOffset(offset) {
      scrollOffset = offset
      revealVisibleItems()
    },
    setViewportHeight(height) {
      viewportHeight = height
      revealVisibleItems()
    },
  }
}