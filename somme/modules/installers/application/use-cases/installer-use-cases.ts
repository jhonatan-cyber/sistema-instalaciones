import { InstallerNotFoundError } from "../../domain/installer"
import type {
  ListInstallerRepository,
  GetInstallerRepository,
  InstallerResponse,
} from "../ports/installer-repository"

export class ListInstallersUseCase {
  constructor(private readonly repository: ListInstallerRepository) {}
  async execute(): Promise<InstallerResponse[]> {
    return this.repository.list()
  }
}

export class GetInstallerUseCase {
  constructor(private readonly repository: GetInstallerRepository) {}
  async execute(id: string): Promise<InstallerResponse> {
    const installer = await this.repository.getById(id)
    if (!installer) throw new InstallerNotFoundError()
    return installer
  }
}