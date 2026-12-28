import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const server = createServer(async (request, response) => {
  console.log(request.method, request.url)
  if (request.url !== '/') {
    response.writeHead(404)
    response.end('No page here. Try /')
    return
  }
  try {
    const page = await readFile(new URL('./index.html', import.meta.url))
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    response.end(page)
  } catch (error) {
    console.error(error.message)
    response.writeHead(500)
    response.end('I could not read index.html. Check the server terminal.')
  }
})

server.listen(4177, '127.0.0.1', () => console.log('Open http://127.0.0.1:4177/  •  Ctrl+C stops this server'))
