import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

const geminiProxyPlugin = (env) => ({
  name: 'gemini-proxy',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === '/api/config' && req.method === 'POST') {
        let body = ''
        req.on('data', (chunk) => {
          body += chunk
        })
        req.on('end', () => {
          try {
            const { geminiKey } = JSON.parse(body)
            const envPath = path.resolve(process.cwd(), '.env')
            let content = ''
            if (fs.existsSync(envPath)) {
              content = fs.readFileSync(envPath, 'utf8')
            }

            if (content.includes('GEMINI_API_KEY=')) {
              content = content.replace(/GEMINI_API_KEY=.*/, `GEMINI_API_KEY=${geminiKey}`)
            } else {
              content += (content.endsWith('\n') || content === '' ? '' : '\n') + `GEMINI_API_KEY=${geminiKey}\n`
            }

            fs.writeFileSync(envPath, content, 'utf8')
            env.GEMINI_API_KEY = geminiKey

            res.writeHead(200, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ success: true }))
          } catch (e) {
            res.writeHead(500, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ error: e.message }))
          }
        })
      } else if (req.url.startsWith('/api/audit') && req.method === 'POST') {
        let body = ''
        req.on('data', (chunk) => {
          body += chunk
        })
        req.on('end', async () => {
          try {
            const { promptText, notesText, geminiModel, geminiKey } = JSON.parse(body)
            const apiKey = geminiKey || env.GEMINI_API_KEY || process.env.GEMINI_API_KEY

            if (!apiKey) {
              res.writeHead(400, { 'Content-Type': 'application/json' })
              res.end(JSON.stringify({ error: { message: 'Gemini API Key is not set. Please enter it in the settings UI or configure GEMINI_API_KEY in the server\'s .env file.' } }))
              return
            }

            const response = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [
                    {
                      parts: [
                        {
                          text: `${promptText}\n\nAUDIT NOTES TO ANALYZE:\n${notesText}`
                        }
                      ]
                    }
                  ]
                })
              }
            )

            const data = await response.json()
            res.writeHead(response.status, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify(data))
          } catch (err) {
            res.writeHead(500, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({ error: { message: err.message } }))
          }
        })
      } else {
        next()
      }
    })
  }
})

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), geminiProxyPlugin(env)],
    server: {
      port: 3000,
      open: true
    }
  }
})
