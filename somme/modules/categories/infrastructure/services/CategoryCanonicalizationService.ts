/**
 * CategoryCanonicalizationService - Infrastructure-level operations for category canonicalization
 * These functions require Prisma (transaction client) and cannot live in the domain layer.
 * Migrated from lib/categories/canonicalization.ts
 */

import type { Prisma } from "@prisma/client"
import {
  sanitizeCategoryName,
  getCategorySemanticKey,
  normalizeCategoryDescription,
  shouldUpdateCategoryDescription,
  sortCanonicalCategories,
  getDetailSubcategoryName,
  type CategoryWithCounts,
} from "../../domain/services/CategoryDomainService"

type CategoryTx = Omit<
  Prisma.TransactionClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>

// ============================================================================
// QUERY HELPERS
// ============================================================================

async function getParentCategories(tx: CategoryTx) {
  return tx.category.findMany({
    where: { parentId: null },
    select: {
      id: true,
      name: true,
      description: true,
      parentId: true,
      _count: {
        select: {
          children: true,
          products: true,
          productCatalogs: true,
        },
      },
    },
  })
}

async function getChildCategories(tx: CategoryTx, parentId: string) {
  return tx.category.findMany({
    where: { parentId },
    select: {
      id: true,
      name: true,
      description: true,
      parentId: true,
      _count: {
        select: {
          children: true,
          products: true,
          productCatalogs: true,
        },
      },
    },
  })
}

// ============================================================================
// CANONICAL OPERATIONS
// ============================================================================

export async function findCanonicalParentCategoryByName(tx: CategoryTx, name: string) {
  const semanticKey = getCategorySemanticKey(name)
  const parents = await getParentCategories(tx)
  const candidates = parents.filter((category) => getCategorySemanticKey(category.name) === semanticKey)

  if (candidates.length === 0) return null

  return [...candidates].sort(sortCanonicalCategories)[0]
}

export async function resolveCanonicalParentCategory(tx: CategoryTx, categoryId: string) {
  const current = await tx.category.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      name: true,
      description: true,
      parentId: true,
      _count: {
        select: {
          children: true,
          products: true,
          productCatalogs: true,
        },
      },
    },
  })

  if (!current) {
    throw new Error("Categoria no encontrada")
  }

  if (current.parentId) {
    return current
  }

  return (await findCanonicalParentCategoryByName(tx, current.name)) ?? current
}

export async function ensureCanonicalSubcategory(
  tx: CategoryTx,
  parentId: string,
  name: string,
  description?: string | null,
) {
  const semanticKey = getCategorySemanticKey(name)
  const siblings = await getChildCategories(tx, parentId)
  const existing = siblings.find((candidate) => getCategorySemanticKey(candidate.name) === semanticKey)

  if (existing) {
    if (shouldUpdateCategoryDescription(existing.description, description, existing.name)) {
      return tx.category.update({
        where: { id: existing.id },
        data: { description: normalizeCategoryDescription(description) },
        select: {
          id: true,
          name: true,
          description: true,
          parentId: true,
          _count: {
            select: {
              children: true,
              products: true,
              productCatalogs: true,
            },
          },
        },
      })
    }

    return existing
  }

  return tx.category.create({
    data: {
      name: sanitizeCategoryName(name),
      description: normalizeCategoryDescription(description),
      parentId,
      active: true,
    },
    select: {
      id: true,
      name: true,
      description: true,
      parentId: true,
      _count: {
        select: {
          children: true,
          products: true,
          productCatalogs: true,
        },
      },
    },
  })
}

async function mergeDuplicateSubcategoryIntoCanonical(tx: CategoryTx, canonicalId: string, duplicateId: string) {
  await tx.product.updateMany({
    where: { categoryId: duplicateId },
    data: { categoryId: canonicalId },
  })

  await tx.category.delete({
    where: { id: duplicateId },
  })
}

async function consolidateSiblingSubcategories(tx: CategoryTx, parentId: string) {
  const children = await getChildCategories(tx, parentId)
  const grouped = new Map<string, CategoryWithCounts[]>()

  for (const child of children) {
    const key = getCategorySemanticKey(child.name)
    grouped.set(key, [...(grouped.get(key) ?? []), child])
  }

  let mergedSubcategories = 0

  for (const group of grouped.values()) {
    if (group.length <= 1) continue

    const [canonical, ...duplicates] = [...group].sort(sortCanonicalCategories)
    for (const duplicate of duplicates) {
      await mergeDuplicateSubcategoryIntoCanonical(tx, canonical.id, duplicate.id)
      mergedSubcategories++
    }
  }

  return mergedSubcategories
}

async function mergeParentCategoryIntoCanonical(
  tx: CategoryTx,
  canonical: CategoryWithCounts,
  duplicate: CategoryWithCounts,
) {
  const canonicalDetailName = getDetailSubcategoryName(canonical.name, canonical.description)
  if (canonicalDetailName) {
    const canonicalDetailSubcategory = await ensureCanonicalSubcategory(tx, canonical.id, canonicalDetailName)
    await tx.product.updateMany({
      where: {
        categoryId: canonical.id,
        parentId: null,
      },
      data: {
        categoryId: canonicalDetailSubcategory.id,
        parentId: canonical.id,
      },
    })
  }

  const duplicateChildren = await getChildCategories(tx, duplicate.id)

  for (const child of duplicateChildren) {
    const canonicalSiblings = await getChildCategories(tx, canonical.id)
    const existingSibling = canonicalSiblings.find(
      (candidate) => getCategorySemanticKey(candidate.name) === getCategorySemanticKey(child.name),
    )

    if (existingSibling) {
      await mergeDuplicateSubcategoryIntoCanonical(tx, existingSibling.id, child.id)
      continue
    }

    await tx.category.update({
      where: { id: child.id },
      data: { parentId: canonical.id },
    })
  }

  const duplicateDetailName = getDetailSubcategoryName(duplicate.name, duplicate.description)
  if (duplicateDetailName) {
    const duplicateDetailSubcategory = await ensureCanonicalSubcategory(tx, canonical.id, duplicateDetailName)
    await tx.product.updateMany({
      where: {
        categoryId: duplicate.id,
        parentId: null,
      },
      data: {
        categoryId: duplicateDetailSubcategory.id,
        parentId: canonical.id,
      },
    })

    await tx.product.updateMany({
      where: {
        parentId: duplicate.id,
      },
      data: { parentId: canonical.id },
    })
  } else {
    await tx.product.updateMany({
      where: { categoryId: duplicate.id },
      data: { categoryId: canonical.id },
    })
    await tx.product.updateMany({
      where: { parentId: duplicate.id },
      data: { parentId: canonical.id },
    })
  }

  await tx.productCatalog.updateMany({
    where: { categoryId: duplicate.id },
    data: { categoryId: canonical.id },
  })

  await tx.category.delete({
    where: { id: duplicate.id },
  })
}

export async function consolidateDuplicateParentCategories(tx: CategoryTx) {
  const parents = await getParentCategories(tx)
  const grouped = new Map<string, CategoryWithCounts[]>()

  for (const parent of parents) {
    const key = getCategorySemanticKey(parent.name)
    grouped.set(key, [...(grouped.get(key) ?? []), parent])
  }

  let mergedParents = 0
  let mergedSubcategories = 0

  for (const group of grouped.values()) {
    if (group.length <= 1) continue

    const [canonical, ...duplicates] = [...group].sort(sortCanonicalCategories)
    for (const duplicate of duplicates) {
      await mergeParentCategoryIntoCanonical(tx, canonical, duplicate)
      mergedParents++
    }
  }

  const refreshedParents = await getParentCategories(tx)
  for (const parent of refreshedParents) {
    mergedSubcategories += await consolidateSiblingSubcategories(tx, parent.id)
  }

  return { mergedParents, mergedSubcategories }
}

export async function materializeCategoryDescriptionSubcategories(tx: CategoryTx) {
  const parents = await getParentCategories(tx)
  let createdOrReusedSubcategories = 0

  for (const parent of parents) {
    const detailName = getDetailSubcategoryName(parent.name, parent.description)
    if (!detailName) continue

    const subcategory = await ensureCanonicalSubcategory(tx, parent.id, detailName)

    await tx.product.updateMany({
      where: {
        categoryId: parent.id,
        parentId: null,
      },
      data: {
        categoryId: subcategory.id,
        parentId: parent.id,
      },
    })

    createdOrReusedSubcategories++
  }

  return createdOrReusedSubcategories
}
