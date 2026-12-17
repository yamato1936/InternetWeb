import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createHttpServer } from "../src/server.js";

test("MCP launch returns the embedded world, not a public website", async () => {
  const http = createHttpServer();
  await new Promise(resolve => http.listen(0,"127.0.0.1",resolve));
  const base = new URL("http://127.0.0.1:"+http.address().port);
  const client = new Client({name:"internetweb-test",version:"1"});
  try {
    const root = await fetch(base);
    assert.equal(root.status,404);
    assert.match(root.headers.get("x-robots-tag"),/noindex/);
    await client.connect(new StreamableHTTPClientTransport(new URL("/mcp",base)));
    const tools = await client.listTools();
    const tool = tools.tools.find(t => t.name === "enter_nowhere");
    assert.ok(tool);
    const uri = tool._meta.ui.resourceUri;
    const result = await client.callTool({name:"enter_nowhere",arguments:{}});
    assert.equal(result.structuredContent.world,"NOWHERE");
    assert.equal(result.structuredContent.version,"0.2.1");
    assert.match(uri,/^ui:\/\/internetweb\/nowhere-v0\.2\.1-[a-f0-9]{16}\.html$/);
    const resource = await client.readResource({uri});
    assert.equal(resource.contents[0].mimeType,"text/html;profile=mcp-app");
    assert.match(resource.contents[0].text,/<title>NOWHERE<\/title>/);
    assert.match(resource.contents[0].text,/NOWHERE v0\.2\.1/);
    const digest=createHash("sha256").update(resource.contents[0].text).digest("hex").slice(0,16);
    assert.equal(uri,`ui://internetweb/nowhere-v0.2.1-${digest}.html`);
    assert.equal(result.structuredContent.buildId,digest);
    assert.ok(resource.contents[0].text.length>10000,"UI bundle is present");
  } finally {
    await client.close();
    await new Promise(resolve => http.close(resolve));
  }
});
