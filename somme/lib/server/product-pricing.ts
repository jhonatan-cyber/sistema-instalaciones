import { prisma } from "@/lib/prisma";
import { DEFAULT_CUSTOMER_PRICE_MULTIPLIER } from "@/lib/product-pricing";

export async function getCustomerPriceMultiplier() {
  const settings = await prisma.productPricingSetting.findUnique({
    where: { id: "global" },
  });
  return settings
    ? Number(settings.customerPriceMultiplier)
    : DEFAULT_CUSTOMER_PRICE_MULTIPLIER;
}
