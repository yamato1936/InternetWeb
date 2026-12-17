import { handleMcpRequest } from "../src/server.js";

// Vercel may already have parsed the JSON request body.
export default async function handler(req,res) {
  if(req.method!=="POST") return handleMcpRequest(req,res);
  let body=req.body;
  if(typeof body==="string" || Buffer.isBuffer(body)){
    try{body=JSON.parse(body.toString());}
    catch{res.setHeader("Content-Type","application/json");return res.writeHead(400).end(JSON.stringify({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}}));}
  }
  return handleMcpRequest(req,res,body);
}
