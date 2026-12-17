import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import handler from "../api/mcp.js";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StreamableHTTPClientTransport} from "@modelcontextprotocol/sdk/client/streamableHttp.js";

test("cloud adapter supports pre-parsed JSON, MCP discovery and UI fetch",async()=>{
  const http=createServer(async(req,res)=>{
    if(req.method==="POST"){
      let raw="";for await(const chunk of req)raw+=chunk;
      req.body=JSON.parse(raw);
    }
    await handler(req,res);
  });
  await new Promise(resolve=>http.listen(0,"127.0.0.1",resolve));
  const url=new URL("http://127.0.0.1:"+http.address().port+"/mcp");
  const client=new Client({name:"cloud-smoke",version:"1"});
  try{
    assert.equal((await fetch(url)).status,405);
    const blocked=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://untrusted.example"},body:"{}"});
    assert.equal(blocked.status,403);
    await client.connect(new StreamableHTTPClientTransport(url));
    const {tools}=await client.listTools();
    const tool=tools.find(t=>t.name==="enter_nowhere");assert.ok(tool);
    const result=await client.callTool({name:tool.name,arguments:{}});
    assert.equal(result.structuredContent.version,"0.2.1");
    const resource=await client.readResource({uri:tool._meta.ui.resourceUri});
    assert.match(resource.contents[0].text,/NOWHERE v0\.2\.1/);
  }finally{
    await client.close();await new Promise(resolve=>http.close(resolve));
  }
});
