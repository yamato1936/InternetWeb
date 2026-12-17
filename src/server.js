import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";

const script = readFileSync(new URL("../dist/world.js", import.meta.url), "utf8").replace(/<\/script/gi, "<\\/script");
const html = readFileSync(new URL("./world.html", import.meta.url), "utf8").replace("<!-- WORLD_BUNDLE -->", () => "<script>" + script + "</script>");

// ChatGPT treats the UI resource URI as a cache key. Hash the complete HTML
// so any change to the template or bundled code gets a new identifier.
const buildId = createHash("sha256").update(html).digest("hex").slice(0, 16);
const uri = `ui://internetweb/nowhere-v0.2.1-${buildId}.html`;

function createMcp() {
  const server = new McpServer({ name: "InternetWeb", version: "0.2.1" });
  registerAppResource(server, "NOWHERE", uri, {}, async () => ({
    contents: [{ uri, mimeType: RESOURCE_MIME_TYPE, text: html,
      _meta: { ui: { prefersBorder: false, csp: { connectDomains: [], resourceDomains: [] } } } }]
  }));
  registerAppTool(server, "enter_nowhere", {
    title: "Enter NOWHERE",
    description: "Launch the interactive, manually controlled NOWHERE voxel world inside the AI host when a user asks to enter NOWHERE, visit the 3D world, or says NOWHEREに行きたい. Does not navigate to an external website or control the player.",
    inputSchema: {},
    annotations: { readOnlyHint: true, openWorldHint: false },
    _meta: { ui: { resourceUri: uri } }
  }, async () => ({
    content: [{ type: "text", text: "NOWHERE is ready. Use the embedded world to explore, mine and build manually. A host with MCP Apps UI support is required." }],
    structuredContent: { world: "NOWHERE", version: "0.2.1", buildId }
  }));
  return server;
}

export async function handleMcpRequest(req, res, parsedBody) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.writeHead(405, { Allow: "POST" }).end();
  // MCP requests are server-to-server. Reject unexpected browser origins.
  const origin = req.headers.origin;
  if (origin && origin !== "https://chatgpt.com" && origin !== "https://chat.openai.com" && origin !== "http://127.0.0.1:6274" && origin !== "http://localhost:6274") return res.writeHead(403).end();
  const server = createMcp();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.once("close", () => { void server.close().catch(console.error); });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, parsedBody);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500).end();
  }
}

export function createHttpServer() {
  return createServer(async (req, res) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    const path = new URL(req.url ?? "/", "http://localhost").pathname;
    if (path === "/health" && req.method === "GET") return res.writeHead(200).end("ok");
    if (path === "/robots.txt" && req.method === "GET") return res.writeHead(200, {"Content-Type":"text/plain"}).end("User-agent: *\nDisallow: /\n");
    if (path !== "/mcp") return res.writeHead(404).end();
    return handleMcpRequest(req, res);
  });
}
if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  const port = Number(process.env.PORT ?? 8787);
  createHttpServer().listen(port, process.env.HOST ?? "127.0.0.1", () => console.log("InternetWeb MCP listening on port " + port + "\nUI resource: " + uri));
}
