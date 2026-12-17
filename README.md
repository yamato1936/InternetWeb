# InternetWeb

**No search engines. No user-facing URLs. Just intent.**

An experiment in publishing interactive products directly inside AI hosts. NOWHERE, a manually controlled 3D world, is the first reference application.

## Prototype

- A natural-language launch tool: `enter_nowhere`.
- An MCP Apps UI rendered inside a compatible AI host.
- A deterministic 48 × 48 voxel landscape with hills, trees, gravity, jumping, mining and creative building.
- No public web page, no external assets, no model calls during gameplay.

The server still has a network endpoint. A host must discover/install the integration first; arbitrary AI clients cannot discover this application automatically. No authentication or persistent world state is implemented yet. Do not treat the development server as AI-only access control.

## Local development

Requires Node.js 22+ and npm.

```sh
npm ci
npm run build
npm test
npm start
```

In another terminal:

```sh
npx @modelcontextprotocol/inspector@latest
```

Select Streamable HTTP and connect to `http://127.0.0.1:8787/mcp`. List tools, call `enter_nowhere`, and read the returned UI resource. Use an MCP Apps-compatible host to test the interactive rendering.

For private ChatGPT development, use an OpenAI Secure MCP Tunnel targeting the local MCP endpoint. Register the tunnel ID as a custom plugin and ask **"Take me to NOWHERE"**. Keep both server and tunnel client running. Never commit credentials. Public distribution requires separate authentication and review.

### Refreshing ChatGPT after UI changes

The UI resource URI contains a hash of the embedded HTML and JavaScript. After rebuilding, restart the server, refresh the InternetWeb connection in ChatGPT Plugins, then use a new conversation. Check the displayed version and the server's logged UI resource. A successful tool call alone does not establish that the host rendered the updated UI.

### Controls

Click/tap the world to focus. WASD or on-screen buttons move; arrow keys or dragging turn the camera. Space jumps. Aim the crosshair at a block: Q or a left click after focusing mines, E or a right click places, 1–4 selects a building material. The HUD reports action success or rejection. The on-screen Mine, Place and Jump buttons also work without keyboard access. Fullscreen is requested from the host when supported. Building materials are unlimited in this creative prototype. Edits reset when the UI is reopened.

## Roadmap

1. Verify the editable world and compact UI in ChatGPT.
2. Add inventory, persistent sessions and authentication.
3. Add an explicit discovery mechanism and test with new users.
4. Package and submit for public distribution; support additional hosts.
5. Extract a reusable publishing SDK and resolver if warranted.

See [architecture](docs/architecture.md).