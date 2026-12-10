export interface ExpenseCategoriesQueryRepository {
  list(): Promise<string[]>
}
