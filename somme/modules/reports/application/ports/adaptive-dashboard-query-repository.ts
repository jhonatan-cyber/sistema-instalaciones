export interface AdaptiveDashboardQueryRepository {
  getStats(input: {
    modules: string[]
    userId?: string | null
  }): Promise<Record<string, unknown>>
}
