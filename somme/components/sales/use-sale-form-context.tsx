"use client"

import React, { createContext, useContext, ReactNode } from "react"
import { UseFormReturn, FieldArrayWithId } from "react-hook-form"
import { Sale, Client, Branch, User, Quotation, Product } from "@/lib/types"
import type { SaleFormData, SaleItemForm } from "./use-sale-form-logic"

type SaleFields = FieldArrayWithId<SaleFormData, "items", "id">[]

interface SaleFormContextType {
    form: UseFormReturn<SaleFormData>
    user: User | null
    sale: Sale | null
    quotation: Quotation | null | undefined
    clients: Client[]
    branches: Branch[]
    fields: SaleFields
    openCashBranchIds: string[]
    isAdmin: boolean
    isManualClient: boolean
    setIsManualClient: (val: boolean) => void
    selectedClient: Client | null
    setSelectedClient: (client: Client | null) => void
    clientOpen: boolean
    setClientOpen: (open: boolean) => void
    productOpen: Record<number, boolean>
    setProductOpen: React.Dispatch<React.SetStateAction<Record<number, boolean>>>
    productSearchQuery: string
    setProductSearchQuery: (query: string) => void
    productsLoading: boolean
    productsError: string | null
    filteredProducts: Product[]
    availableProducts: Product[]
    subtotal: number
    tax: number
    total: number
    handleAddItem: () => void
    handleRemoveItem: (index: number) => void
    handleProductSelect: (index: number, ficha: Product) => void
    handleClientSelect: (client: Client) => void
}

const SaleFormContext = createContext<SaleFormContextType | undefined>(undefined)

export function SaleFormProvider({ 
    children, 
    value 
}: { 
    children: ReactNode, 
    value: SaleFormContextType 
}) {
    return (
        <SaleFormContext.Provider value={value}>
            {children}
        </SaleFormContext.Provider>
    )
}

export function useSaleFormContext() {
    const context = useContext(SaleFormContext)
    if (context === undefined) {
        throw new Error("useSaleFormContext must be used within a SaleFormProvider")
    }
    return context
}
