"use client"

import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { DescriptionListEditor } from "./product-form-support";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import type { ProductFormHandle } from "./product-form-types";

export function ProductDescriptionField({
  form,
  isSuggestingFeatures,
  onSuggestFeatures,
}: {
  form: ProductFormHandle;
  isSuggestingFeatures: boolean;
  onSuggestFeatures: () => void | Promise<void>;
}) {
  return (
<FormField
  control={form.control}
  name="description"
  render={({ field }) => (
    <FormItem>
      <div className="flex items-center justify-between">
        <FormLabel>Descripción</FormLabel>
        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onSuggestFeatures}
                            disabled={isSuggestingFeatures}
                            className="h-8 px-3 text-xs"
                        >
          <Sparkles className="h-3 w-3 mr-1" />
          {isSuggestingFeatures ? "Generando..." : "Sugerir con IA"}
        </Button>
      </div>
      <FormControl>
        <DescriptionListEditor
                            value={field.value ?? ""}
                            onChange={field.onChange}
                        />
      </FormControl>
      <FormMessage />
    </FormItem>
  )}
/>
  )
}
