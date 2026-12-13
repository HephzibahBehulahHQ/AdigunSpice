// Publication ownership decision only. It never changes a Pages setting.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
export function publicationDecision({repository,expectedHead,currentMain,pages}){
 if(repository!=='HephzibahBehulahHQ/AdigunSpice')throw Error('Wrong publication repository');
 if(!/^[a-f0-9]{40}$/.test(expectedHead??'')||currentMain!==expectedHead)throw Error('Reviewed current main differs');
 if(pages?.cname!=='adigunspice.hephzibahbehulah.com')throw Error('Canonical Pages domain differs');
 if(!['legacy','workflow'].includes(pages.build_type))throw Error('Unknown publisher ownership');
 return{publish:pages.build_type==='workflow',mode:pages.build_type};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==6)throw Error('Provide Pages JSON, repository, expected head and current main');
 const result=publicationDecision({pages:JSON.parse(fs.readFileSync(process.argv[2])),repository:process.argv[3],expectedHead:process.argv[4],currentMain:process.argv[5]});
 console.log('publish='+String(result.publish));
}
