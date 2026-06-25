#!/usr/bin/env node
/**
 * ctx2loc — Static file server
 *
 * Serves public/ on PORT (default 8080) or process.env.PORT.
 * Symlink public/app → lib/app, public/browser → lib/browser
 * so the browser component can import calculator.mjs.
 */
import { createServer } from "node:http"
import { readFileSync, statSync } from "node:fs"
import { extname, join, resolve } from "node:path"

const PORT = process.env.PORT || 8080
const PUBLIC = new URL("../../public/", import.meta.url).pathname

const MIMES = {
  ".html": "text/html",
  ".mjs":  "text/javascript",
  ".js":   "text/javascript",
  ".json": "application/json",
  ".css":  "text/css",
  ".png":  "image/png",
  ".svg":  "image/svg+xml",
}

const server = createServer((req, res) => {
  const url = req.url === "/" ? "index.html" : req.url.slice(1)
  const filePath = resolve(PUBLIC, url)
  let stat
  try { stat = statSync(filePath) }
  catch {
    res.writeHead(404, { "Content-Type": "text/plain" })
    res.end("Not found\n")
    return
  }
  const ext = extname(filePath)
  const mime = MIMES[ext] || "application/octet-stream"
  res.writeHead(200, { "Content-Type": mime })
  res.end(readFileSync(filePath))
})

server.listen(PORT, () => {
  console.log(`ctx2loc → http://localhost:${PORT}`)
})
