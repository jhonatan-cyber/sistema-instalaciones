import { useEffect, useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { ClientsView } from "../../features/clients/clients-view"
import {
  createClient,
  deleteClient,
  getClients,
  setClientActive,
  updateClient,
} from "../../lib/mobile-api"
import type { MobileClient, MobileClientInput } from "../../types/mobile"

export default function ClientsScreen() {
  const { token, user } = useAuth()
  const [clients, setClients] = useState<MobileClient[]>([])
  const [searchText, setSearchText] = useState("")
  const [search, setSearch] = useState("")
  const [loadedQuery, setLoadedQuery] = useState<string | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const queryKey = `${user?.id ?? ""}:${search}`

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchText.trim()), 300)
    return () => clearTimeout(timeout)
  }, [searchText])

  useEffect(() => {
    let active = true
    if (!token) {
      return () => {
        active = false
      }
    }

    void getClients(token, search)
      .then((result) => {
        if (!active) return
        setClients(result)
        setError(null)
      })
      .catch((loadError: unknown) => {
        if (!active) return
        setError(loadError instanceof Error ? loadError.message : "No se pudieron cargar los clientes.")
      })
      .finally(() => {
        if (!active) return
        setLoadedQuery(queryKey)
        setIsRefreshing(false)
      })

    return () => {
      active = false
    }
  }, [queryKey, refreshVersion, search, token])

  async function saveClient(clientId: string | null, input: MobileClientInput) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar clientes.")
    const savedClient = clientId
      ? await updateClient(token, clientId, input)
      : await createClient(token, input)
    const matchesSearch = clientMatchesSearch(savedClient, search)
    setClients((current) => {
      if (clientId) {
        return current.flatMap((client) =>
          client.id === clientId
            ? matchesSearch ? [savedClient] : []
            : [client],
        )
      }
      return matchesSearch ? [savedClient, ...current] : current
    })
    return savedClient
  }

  async function toggleClient(clientId: string, active: boolean) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar clientes.")
    const updatedClient = await setClientActive(token, clientId, active)
    setClients((current) => current.map((client) => client.id === clientId ? updatedClient : client))
    return updatedClient
  }

  async function removeClient(clientId: string) {
    if (!token) throw new Error("Inicia sesión nuevamente para administrar clientes.")
    await deleteClient(token, clientId)
    setClients((current) => current.filter((client) => client.id !== clientId))
  }

  function refreshClients() {
    setIsRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }

  return (
    <ClientsView
      clients={clients}
      error={error}
      isLoading={Boolean(token) && loadedQuery !== queryKey}
      isRefreshing={isRefreshing}
      onClearSearch={() => {
        setSearchText("")
        setSearch("")
      }}
      onDelete={removeClient}
      onRefresh={refreshClients}
      onSave={saveClient}
      onSearch={() => setSearch(searchText.trim())}
      onSearchTextChange={setSearchText}
      onToggleActive={toggleClient}
      search={search}
      searchText={searchText}
    />
  )
}

function clientMatchesSearch(client: MobileClient, search: string) {
  const query = search.trim().toLocaleLowerCase()
  if (!query) return true
  return [client.firstName, client.lastName, client.ci, client.phone, client.address]
    .some((value) => value?.toLocaleLowerCase().includes(query))
}