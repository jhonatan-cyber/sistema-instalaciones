import { networkInterfaces } from "node:os"

const virtualInterfacePattern = /virtual|vmware|virtualbox|vbox|hyper[- ]?v|vEthernet|docker|wsl|loopback|tunnel|tailscale|wireguard|zero.?tier|vpn|bluetooth|npcap|hamachi/i

function parseIPv4(address) {
  const octets = address.split(".")
  if (octets.length !== 4 || octets.some((octet) => !/^\d{1,3}$/.test(octet))) {
    return null
  }

  const parsed = octets.map(Number)
  return parsed.every((octet) => octet >= 0 && octet <= 255) ? parsed : null
}

function isPrivateIPv4(octets) {
  const [first, second] = octets
  return first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
}

function interfacePriority(name) {
  if (/wi[- ]?fi|wireless|wlan/i.test(name)) return 0
  if (/ethernet/i.test(name)) return 1
  return 2
}

function addressPriority(octets) {
  if (octets[0] === 192) return 0
  if (octets[0] === 10) return 1
  return 2
}

export function findLanIPv4(interfaces = networkInterfaces()) {
  const candidates = []

  for (const [name, addresses] of Object.entries(interfaces)) {
    if (virtualInterfacePattern.test(name)) continue

    for (const details of addresses ?? []) {
      if ((details.family !== "IPv4" && details.family !== 4) || details.internal) continue

      const octets = parseIPv4(details.address)
      if (!octets || !isPrivateIPv4(octets)) continue

      candidates.push({
        address: details.address,
        interfacePriority: interfacePriority(name),
        addressPriority: addressPriority(octets),
      })
    }
  }

  candidates.sort((left, right) =>
    left.interfacePriority - right.interfacePriority || left.addressPriority - right.addressPriority,
  )

  return candidates[0]?.address ?? null
}

export function getLocalApiUrl(interfaces = networkInterfaces()) {
  const address = findLanIPv4(interfaces)
  return address ? `http://${address}:5000` : null
}