# InternetWeb

**No search engines. No user-facing URLs. Just intent.**

An experiment in publishing interactive products directly inside AI hosts. NOWHERE, a manually controlled 3D world, is the first reference application.

## Prototype

- A natural-language launch tool: `enter_nowhere`.
- An MCP Apps UI rendered inside a compatible AI host.
- A small voxel landscape with manual movement and camera controls.
- No public web page, no external assets, no model calls during gameplay.

The server still has a network endpoint. A host must discover/install the integration first; arbitrary AI clients cannot discover this application automatically. No authentication or persistent world state is implemented yet. Do not treat the development server as AI-only access control.

## Local development

Requires Node.js 22+ and npm.

```sh
npm install
npm run build
npm test
npm start
```

In another terminal:

```sh
npx @modelcontextprotocol/inspector@latest
```

Select Streamable HTTP and connect to `http://127.0.0.1:8787/mcp`. List tools, call `enter_nowhere`, and read the returned UI resource. Use an MCP Apps-compatible host to test the interactive rendering.

For ChatGPT testing, expose the port with a temporary HTTPS tunnel (e.g. `ngrok http 8787`), then add the HTTPS /mcp endpoint as a custom MCP server in ChatGPT Plugins, if your account supports it. Install/select the plugin and ask **"Take me to NOWHERE"** or **"NOWHEREに行きたい"**. The tunnel is a development endpoint, not a public game URL. Do not expose sensitive data.

### Controls

Click/tap the world to focus. WASD or on-screen buttons move, arrow keys or dragging turn the camera. Fullscreen is requested from the host when supported.

## Roadmap

1. Verify launch and 3D rendering in a real AI host.
2. Add world editing, persistent sessions and authentication.
3. Add an explicit discovery mechanism and test with new users.
4. Package and submit for public distribution; support additional hosts.
5. Extract a reusable publishing SDK and resolver if warranted.

See [architecture](docs/architecture.md).