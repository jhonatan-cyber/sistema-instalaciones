"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ProductSchema,
  type ProductInput,
} from "@/modules/products/application/validations/product";
import type { Product, Category, Supplier, Branch, Brand } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

export interface UseProductCatalogOptions {
  categoryId?: string | null;
  product?: Product | null;
}

export function buildProductDefaults(categoryId?: string | null) {
  return {
    code: "",
    name: "",
    sn: undefined,
    categoryId: categoryId ?? "",
    purchasePrice: 0,
    salePrice: 0,
    stock: 0,
    minimumStock: 0,
    unit: "unidad",
    supplierId: "",
    branchId: "",
    brandId: undefined,
    brand: undefined,
    model: undefined,
    nextArrivalDate: undefined,
    description: undefined,
    photo: undefined,
    photos: [],
  };
}

export function useProductCatalog({ categoryId, product }: UseProductCatalogOptions) {
const [categories, setCategories] = useState<Category[]>([])
const [subcategories, setSubcategories] = useState<Category[]>([])
const [brands, setBrands] = useState<Brand[]>([])
const [suppliers, setSuppliers] = useState<Supplier[]>([])
const [, setBranches] = useState<Branch[]>([])
const [selectedCategoryId, setSelectedCategoryId] = useState<string>("")

const form = useForm<ProductInput>({
      resolver: zodResolver(ProductSchema),
      defaultValues: {
          code: "",
          name: "",
          sn: undefined,
          categoryId: categoryId ?? "",
          purchasePrice: 0,
          salePrice: 0,
          stock: 0,
          minimumStock: 0,
          unit: "unidad",
          supplierId: "",
          branchId: "",
          brandId: undefined,
          brand: undefined,
          model: undefined,
          nextArrivalDate: undefined,
          description: undefined,
          photo: undefined,
          photos: [],
      },
  })

  useEffect(() => {
        fetchCategories()
        fetchSuppliers()
        fetchBranches()
        fetchBrands()
    }, [])

// Cargar subcategorías cuando cambian las categorías o el producto
useEffect(() => {
  if (categories.length > 0 && product) {
    loadSubcategoriesForEdit(
      product.subcategoryId
              ? product.categoryId
              : (product.parentId ?? product.categoryId),
    );
  }
}, [categories, product]);

useEffect(() => {
  if (product) {
    const productPhotos = Array.isArray(product.photos)
              ? (product.photos as string[])
              : []
    const selectedLeafCategoryId = product.subcategoryId ?? product.categoryId
    const selectedParentCategoryId = product.subcategoryId
              ? product.categoryId
              : (product.parentId ?? product.categoryId)
    const normalizedPhotos = Array.from(
      new Set(
        [product.photo ?? undefined, ...productPhotos].filter(
          (value): value is string => typeof value === "string" && value.trim().length > 0,
        ),
      ),
    );
    form.reset({
              code: product.code,
              name: product.name,
              sn: product.sn ?? undefined,
              categoryId: selectedLeafCategoryId,
              parentId: product.subcategoryId ? selectedParentCategoryId : null,
              purchasePrice: product.purchasePrice,
              salePrice: product.salePrice,
              stock: product.stock,
              minimumStock: product.minimumStock,
              unit: product.unit ?? "unidad",
              supplierId: product.supplierId ?? "",
              branchId: product.branchId ?? "",
              brandId: product.brandId ?? undefined,
              brand: product.brand ?? undefined,
              model: product.model ?? undefined,
              nextArrivalDate: product.nextArrivalDate
                  ? new Date(product.nextArrivalDate).toISOString().slice(0, 10)
                  : undefined,
              description: product.description ?? undefined,
              photo: product.photo ?? normalizedPhotos[0] ?? undefined,
              photos: normalizedPhotos,
          })
    // Cargar subcategorías si hay una categoría asignada
    if (selectedParentCategoryId) {
              const parentCat = categories.find((c) => c.id === selectedParentCategoryId)
              if (parentCat && parentCat.children) {
                  setSubcategories(parentCat.children.filter((c) => c.active))
              } else {
                  setSubcategories([])
              }
          }
    setSelectedCategoryId(selectedParentCategoryId)
  } else {
          form.reset({
              code: "",
              name: "",
              sn: undefined,
              categoryId: categoryId ?? "",
              parentId: null,
              purchasePrice: 0,
              salePrice: 0,
              stock: 0,
              minimumStock: 0,
              unit: "unidad",
              supplierId: "",
              branchId: "",
              brandId: undefined,
              brand: undefined,
              model: undefined,
              nextArrivalDate: undefined,
              description: undefined,
              photo: undefined,
              photos: [],
              active: true,
          })
          setSubcategories([])
          setSelectedCategoryId(categoryId ?? "")
          if (categoryId) {
              updateSubcategories(categoryId)
          }
      }
}, [product, form, categoryId, categories]);

async function fetchCategories() {
      try {
          const response = await apiFetchJson<{ data: Category[]; count: number } | Category[]>(
              "/api/categories"
          )

          const list = Array.isArray(response)
              ? (response as Category[])
              : Array.isArray(response.data)
                  ? (response.data as Category[])
                  : []

          setCategories(list.filter((c) => c.active))
      } catch {
          return
      }
  }

async function fetchSuppliers() {
      try {
          const data = await apiFetchJson<Supplier[]>("/api/suppliers")
          setSuppliers(Array.isArray(data) ? data : [])
      } catch {
          return
      }
  }

async function fetchBranches() {
      try {
          const data = await apiFetchJson<Branch[]>("/api/branches")
          setBranches(Array.isArray(data) ? data : [])
      } catch {
          return
      }
  }

async function fetchBrands() {
      try {
          const response = await apiFetchJson<{ data: Brand[]; count: number } | Brand[]>(
              "/api/brands"
          )

          const list = Array.isArray(response)
              ? (response as Brand[])
              : Array.isArray(response.data)
                  ? (response.data as Brand[])
                  : []

          setBrands(list.filter((b) => b.active))
      } catch {
          return
      }
  }

function updateSubcategories(categoryId: string) {
  setSelectedCategoryId(categoryId)
  form.setValue("parentId", null, {
    shouldDirty: true,
    shouldValidate: true,
  });

  // Buscar las subcategorías de la categoría seleccionada
  const parentCategory = categories.find((c) => c.id === categoryId)
  if (
    parentCategory &&
    parentCategory.children &&
    parentCategory.children.length > 0
  ) {
          setSubcategories(parentCategory.children)
      } else {
                  setSubcategories([])
              }
}

function loadSubcategoriesForEdit(categoryId: string) {
  // Cargar subcategorías para modo edición (solo activas)
  const parentCategory = categories.find((c) => c.id === categoryId)
  if (
    parentCategory &&
    parentCategory.children &&
    parentCategory.children.length > 0
  ) {
          setSubcategories(parentCategory.children.filter((c) => c.active))
      }
}

  const [brandOpen, setBrandOpen] = useState(false);
  const [brandSearch, setBrandSearch] = useState("");

  return {
    form,
    categories,
    subcategories,
    brands,
    suppliers,
    selectedCategoryId,
    brandOpen,
    setBrandOpen,
    brandSearch,
    setBrandSearch,
    updateSubcategories,
  };
}
