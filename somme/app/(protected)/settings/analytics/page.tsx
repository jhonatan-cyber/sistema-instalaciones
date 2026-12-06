"use client";

import { PWAAnalyticsDashboard } from "@/components/pwa/pwa-analytics-dashboard";
import { PageHeader } from "@/components/common/page-header";
import { FadeIn } from "@/components/common/page-transition";

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <FadeIn direction="left">
        <PageHeader
          title="Analytics PWA"
          description="Monitoreo detallado del rendimiento y uso de la aplicación"
        />
      </FadeIn>

      <FadeIn delay={0.1}>
        <PWAAnalyticsDashboard />
      </FadeIn>
    </div>
  );
}