import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {mime} from './preview-server.mjs';
const root=process.cwd(),port=Number(process.env.PORT||5200);
http.createServer(async(req,res)=>{
  try {
    let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(path.startsWith('/art/'))path='/public'+path;
    let file=resolve(root,'.'+path);
    if(file!==root&&!file.startsWith(root+'/'))throw new Error('path');
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-cache'});res.end(body);
  } catch {res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`한바탕 · http://127.0.0.1:${port}`));
