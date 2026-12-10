export interface ExpenseDetailsRepository {
  getById(id: string): Promise<unknown | null>
}
