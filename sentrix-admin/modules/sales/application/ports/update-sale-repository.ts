import type { UpdateSaleInput, FullUpdateSaleInput } from "../../domain/update-sale"





export interface PartialUpdateSaleRepository {
  update(input: UpdateSaleInput): Promise<unknown>
}





export interface FullUpdateSaleRepository {
  updateFull(input: FullUpdateSaleInput): Promise<unknown>
}
