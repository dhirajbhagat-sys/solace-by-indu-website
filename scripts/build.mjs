import { readdir, mkdir, copyFile, rm } from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
for(const entry of await readdir('.',{withFileTypes:true})){
  if(entry.isFile() && /\.(html|css|js|png|jpe?g|webp|svg|ico|woff2?|pdf|txt)$/i.test(entry.name)) await copyFile(entry.name,'dist/'+entry.name);
}
