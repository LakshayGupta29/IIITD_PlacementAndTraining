import {build} from 'esbuild';
import {resolve} from 'node:path';
const alias={express:'router',multer:'upload',crypto:'crypto','node:crypto':'crypto','node:path':'path','node:fs':'fs','node:zlib':'zlib',bcrypt:'bcrypt',nodemailer:'nodemailer'};
await build({entryPoints:['rules/main.js'],bundle:true,platform:'browser',format:'iife',globalName:'Placement',target:'es2022',
 alias:Object.fromEntries(Object.entries(alias).map(([k,v])=>[k,resolve('rules/adapters/'+v+'.js')])),
 outfile:'src/main/resources/domain.js',legalComments:'eof',drop:['console']});
