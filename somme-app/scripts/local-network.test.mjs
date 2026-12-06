import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { findLanIPv4, getLocalApiUrl } from "./local-network.mjs"

function address(ip, family = "IPv4", internal = false) {
  return { address: ip, family, internal, netmask: "255.255.255.0", mac: "00:00:00:00:00:00", cidr: `${ip}/24` }
}

describe("local network address selection", () => {
  it("prefers the active Wi-Fi interface and ignores virtual adapters", () => {
    const interfaces = {
      "vEthernet (Default Switch)": [address("192.168.56.1")],
      Ethernet: [address("10.0.0.15")],
      "Wi-Fi": [address("192.168.0.7")],
    }

    assert.equal(findLanIPv4(interfaces), "192.168.0.7")
    assert.equal(getLocalApiUrl(interfaces), "http://192.168.0.7:8000")
  })

  it("falls back to a physical Ethernet interface", () => {
    const interfaces = {
      "Loopback Pseudo-Interface 1": [address("127.0.0.1", "IPv4", true)],
      "Ethernet 2": [address("10.12.0.8")],
    }

    assert.equal(findLanIPv4(interfaces), "10.12.0.8")
  })

  it("returns null if there is no private IPv4 address on a physical interface", () => {
    const interfaces = {
      "Wi-Fi": [address("169.254.1.2"), address("203.0.113.9")],
      "VirtualBox Host-Only Network": [address("192.168.56.1")],
    }

    assert.equal(findLanIPv4(interfaces), null)
    assert.equal(getLocalApiUrl(interfaces), null)
  })
})