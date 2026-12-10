"use client"

import { useGlobalBarcodeScanner } from "@/hooks/use-global-barcode-scanner"

export function GlobalBarcodeScanner() {
  useGlobalBarcodeScanner()
  return null
}
