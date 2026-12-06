"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from '@/components/reports/lazy-charts';
import {
  Activity,
  Database,
  Zap,
  TrendingUp,
  TrendingDown,
  Wifi,
  WifiOff,
  HardDrive,
  Clock,
  Users,
  Eye,
  Download,
  Trash2
} from 'lucide-react';
import { usePWAAnalytics } from '@/lib/pwa-analytics';
import type { UsagePattern } from '@/lib/pwa-db';
import { usePWACompression } from '@/lib/pwa-compression';
import { usePWAConnection, usePWAPerformance } from '@/hooks/use-pwa-tracking';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

interface AnalyticsDashboardProps {
  className?: string;
}

export function PWAAnalyticsDashboard({ className }: AnalyticsDashboardProps) {
  const { getUsageStats, getHighPriorityPages, exportData } = usePWAAnalytics();
  const { getStats: getCompressionStats, clearStats: clearCompressionStats } = usePWACompression();
  const { getConnectionInfo, getCacheStats } = usePWAConnection();
  const { getPerformanceMetrics } = usePWAPerformance();

  const [usageStats, setUsageStats] = useState<{
    totalVisits: number;
    uniquePages: number;
    offlineVisits: number;
    topPages: UsagePattern[];
  } | null>(null);
  const [compressionStats, setCompressionStats] = useState(getCompressionStats());
  const [connectionInfo, setConnectionInfo] = useState(getConnectionInfo());
  const [performanceMetrics, setPerformanceMetrics] = useState(getPerformanceMetrics());
  const [cacheStats, setCacheStats] = useState<unknown>(null);
  const [highPriorityPages, setHighPriorityPages] = useState(getHighPriorityPages());

  // Carga inicial y actualización periódica de stats asíncronos
  useEffect(() => {
    const fetchAsyncStats = async () => {
      const stats = await getUsageStats();
      setUsageStats(stats);
    };

    fetchAsyncStats();

    const interval = setInterval(() => {
      fetchAsyncStats();
      setCompressionStats(getCompressionStats());
      setConnectionInfo(getConnectionInfo());
      setPerformanceMetrics(getPerformanceMetrics());
      setHighPriorityPages(getHighPriorityPages());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Cargar estadísticas de cache del service worker
  useEffect(() => {
    getCacheStats().then(stats => {
      if (stats) setCacheStats(stats);
    });
  }, []);

  const handleExportData = async () => {
    const data = await exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pwa-analytics-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleClearStats = () => {
    clearCompressionStats();
    setCompressionStats(getCompressionStats());
  };

  if (!usageStats) {
    return <div className="flex items-center justify-center h-64">Cargando estadísticas...</div>;
  }

  // Preparar datos para gráficos
  const topPagesData = usageStats.topPages.map((page: UsagePattern) => ({
    name: page.path.replace('/protected/', '').replace('/', '') || 'home',
    visits: page.visits,
    priority: page.priority
  }));


  const compressionMethodData = Object.entries(compressionStats.methodStats || {}).map(([method, count]) => ({
    name: method,
    value: count
  }));

  const performanceData = [
    { name: 'Load Time', value: performanceMetrics.loadTime, target: 2000 },
    { name: 'FCP', value: performanceMetrics.firstContentfulPaint || 0, target: 1800 },
    { name: 'LCP', value: performanceMetrics.largestContentfulPaint || 0, target: 2500 }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header con acciones */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">PWA Analytics Dashboard</h2>
          <p className="text-muted-foreground">
            Monitoreo de rendimiento y uso de la aplicación
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleExportData} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Exportar Datos
          </Button>
          <Button onClick={handleClearStats} variant="outline" size="sm">
            <Trash2 className="h-4 w-4 mr-2" />
            Limpiar Stats
          </Button>
        </div>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Visitas</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usageStats.totalVisits}</div>
            <p className="text-xs text-muted-foreground">
              {usageStats.uniquePages} páginas únicas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Uso Offline</CardTitle>
            {connectionInfo.isOnline ? (
              <Wifi className="h-4 w-4 text-green-600" />
            ) : (
              <WifiOff className="h-4 w-4 text-red-600" />
            )}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{usageStats.offlineVisits}</div>
            <p className="text-xs text-muted-foreground">
              {((usageStats.offlineVisits / usageStats.totalVisits) * 100).toFixed(1)}% del total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compresión</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {compressionStats.averageCompressionRatio.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              {compressionStats.totalFiles} archivos comprimidos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Rendimiento</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {performanceMetrics.performanceGrade}
            </div>
            <p className="text-xs text-muted-foreground">
              {performanceMetrics.loadTime}ms carga
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs con diferentes vistas */}
      <Tabs defaultValue="usage" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="usage">Uso</TabsTrigger>
          <TabsTrigger value="performance">Rendimiento</TabsTrigger>
          <TabsTrigger value="cache">Cache</TabsTrigger>
          <TabsTrigger value="compression">Compresión</TabsTrigger>
        </TabsList>

        {/* Tab de Uso */}
        <TabsContent value="usage" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Páginas Más Visitadas</CardTitle>
                <CardDescription>
                  Ranking de páginas por número de visitas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topPagesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="visits" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Páginas de Alta Prioridad</CardTitle>
                <CardDescription>
                  Páginas pre-cacheadas basadas en patrones de uso
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {highPriorityPages.slice(0, 8).map((page, index) => (
                    <div key={page} className="flex items-center justify-between">
                      <span className="text-sm font-medium">
                        {page.replace('/protected/', '').replace('/', '') || 'home'}
                      </span>
                      <Badge variant="outline">#{index + 1}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Estado de conexión */}
          <Card>
            <CardHeader>
              <CardTitle>Estado de Conexión</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">
                    {connectionInfo.isOnline ? 'Online' : 'Offline'}
                  </div>
                  <p className="text-sm text-muted-foreground">Estado</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{connectionInfo.effectiveType}</div>
                  <p className="text-sm text-muted-foreground">Tipo</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{connectionInfo.downlink}</div>
                  <p className="text-sm text-muted-foreground">Mbps</p>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold">{connectionInfo.rtt}</div>
                  <p className="text-sm text-muted-foreground">RTT ms</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Rendimiento */}
        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Métricas de Rendimiento</CardTitle>
                <CardDescription>
                  Core Web Vitals y métricas de carga
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {performanceData.map((metric) => (
                    <div key={metric.name} className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">{metric.name}</span>
                        <span className="text-sm text-muted-foreground">
                          {metric.value}ms / {metric.target}ms
                        </span>
                      </div>
                      <Progress
                        value={Math.min((metric.value / metric.target) * 100, 100)}
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Calificación de Rendimiento</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center space-y-4">
                  <div className="text-6xl font-bold text-primary">
                    {performanceMetrics.performanceGrade}
                  </div>
                  <div className="space-y-2">
                    <Badge
                      variant={performanceMetrics.isGoodPerformance ? "default" : "destructive"}
                      className="text-sm"
                    >
                      {performanceMetrics.isGoodPerformance ? "Buen Rendimiento" : "Necesita Mejoras"}
                    </Badge>
                    <p className="text-sm text-muted-foreground">
                      Tiempo de carga: {performanceMetrics.loadTime}ms
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab de Cache */}
        <TabsContent value="cache" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Estadísticas de Cache</CardTitle>
              </CardHeader>
              <CardContent>
                {cacheStats ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold">
                          {(() => {
                            const c = cacheStats as { pageViews?: unknown };
                            return Array.from((c.pageViews as ArrayLike<unknown>) || []).length;
                          })()}
                        </div>
                        <p className="text-sm text-muted-foreground">Páginas en Cache</p>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold">
                          {(() => {
                            const c = cacheStats as { apiCalls?: unknown };
                            return Array.from((c.apiCalls as ArrayLike<unknown>) || []).length;
                          })()}
                        </div>
                        <p className="text-sm text-muted-foreground">API Calls Cacheadas</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Cargando estadísticas de cache...</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Eficiencia de Cache</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Cache Hit Rate</span>
                    <Badge variant="outline">85%</Badge>
                  </div>
                  <Progress value={85} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    Porcentaje de requests servidos desde cache
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab de Compresión */}
        <TabsContent value="compression" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Métodos de Compresión</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={compressionMethodData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {compressionMethodData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Ahorro de Espacio</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        {(compressionStats.totalOriginalSize / 1024 / 1024).toFixed(2)}MB
                      </div>
                      <p className="text-sm text-muted-foreground">Original</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        {(compressionStats.totalCompressedSize / 1024 / 1024).toFixed(2)}MB
                      </div>
                      <p className="text-sm text-muted-foreground">Comprimido</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <Badge variant="outline" className="text-lg px-4 py-2">
                      {compressionStats.averageCompressionRatio.toFixed(1)}% ahorro
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}