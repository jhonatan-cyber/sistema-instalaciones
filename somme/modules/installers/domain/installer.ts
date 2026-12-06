export type InstallerInput = {
  ci: string
  firstName: string
  lastName: string
  email: string
  phone?: string | null
  address?: string | null
  image?: string | null
}

export class InstallerNotFoundError extends Error {
  constructor() {
    super("Instalador no encontrado")
    this.name = "InstallerNotFoundError"
  }
}

export function isInstallerDomainError(error: unknown): error is InstallerNotFoundError {
  return error instanceof InstallerNotFoundError
}