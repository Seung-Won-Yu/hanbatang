import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {pathToFileURL} from 'node:url';

export const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.json':'application/json','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};

// Serve the built files under the same project prefix as GitHub Pages, without dev asset aliases. Like Pages, an address that is not there gets 404.html.
export function createPreviewServer({root=resolve('dist'),basePath='/hanbatang/'}={}){
  if(!/^\/(?:[A-Za-z0-9_-]+\/)*$/.test(basePath))throw new Error('Use a slash-delimited project path.');
  root=resolve(root);
  return http.createServer(async(req,res)=>{
    try{
      const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(path==='/'&&basePath!=='/'){res.writeHead(302,{Location:basePath});res.end();return;}
      if(!path.startsWith(basePath))throw new Error('outside project');
      let file=resolve(root,path.slice(basePath.length)||'index.html');
      if(file!==root&&!file.startsWith(root+'/'))throw new Error('outside build');
      if((await stat(file)).isDirectory())file=resolve(file,'index.html');
      const body=await readFile(file);
      res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':body.length,'Cache-Control':'no-cache'});res.end(body);
    }catch{const page=await readFile(resolve(root,'404.html')).catch(()=>'Not found');res.writeHead(404,{'Content-Type':mime['.html']});res.end(page);}
  });
}

if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
  const port=Number(process.env.PREVIEW_PORT||5201),basePath=process.env.PREVIEW_BASE||'/hanbatang/';
  const server=createPreviewServer({basePath});
  server.listen(port,'127.0.0.1',()=>console.log(`Built preview · http://127.0.0.1:${server.address().port}${basePath}`));
}
