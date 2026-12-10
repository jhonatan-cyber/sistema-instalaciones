import { spawn } from "node:child_process"
import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { getLocalApiUrl } from "./local-network.mjs"

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const envPath = path.join(appRoot, ".env")
const apiUrl = process.env.SOMME_API_URL?.trim() || getLocalApiUrl()

if (!apiUrl) {
  console.error("No se encontró una IP IPv4 privada activa. Conéctate a una red Wi-Fi o define SOMME_API_URL.")
  process.exit(1)
}

let envContent = ""
try {
  envContent = await readFile(envPath, "utf8")
} catch (error) {
  if (error.code !== "ENOENT") throw error
}

const envLines = envContent.split(/\r?\n/)
const apiUrlLine = `EXPO_PUBLIC_API_URL=${apiUrl}`
const existingApiUrlLine = envLines.findIndex((line) => /^\s*EXPO_PUBLIC_API_URL\s*=/.test(line))

if (existingApiUrlLine === -1) {
  envLines.push(apiUrlLine)
} else {
  envLines[existingApiUrlLine] = apiUrlLine
}

await writeFile(envPath, `${envLines.filter((line, index) => line || index < envLines.length - 1).join("\n")}\n`, "utf8")
process.env.EXPO_PUBLIC_API_URL = apiUrl

console.log(`API móvil configurada: ${apiUrl}`)

const expoCli = path.join(appRoot, "node_modules", "expo", "bin", "cli")
const child = spawn(process.execPath, [expoCli, "start", ...process.argv.slice(2)], {
  cwd: appRoot,
  env: process.env,
  stdio: "inherit",
})

child.on("error", (error) => {
  console.error(`No se pudo iniciar Expo: ${error.message}`)
  process.exitCode = 1
})

child.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0)
})