export interface DeleteExpenseRepository {
  delete(id: string): Promise<unknown>
}
