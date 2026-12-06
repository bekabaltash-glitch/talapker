import {randomBytes, scryptSync} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const parent=fileURLToPath(new URL('../.appdata/',import.meta.url));
await mkdir(parent,{recursive:true});
const directory=join(parent,'admin-access');
// An existing credential set must never be silently overwritten.
await mkdir(directory,{mode:0o700});
const accounts=[],lines=[];
for(const login of ['bekasyl','admin2']){
  const password=randomBytes(21).toString('base64url');
  const salt=randomBytes(16).toString('hex');
  accounts.push({login,salt,hash:scryptSync(password,salt,64).toString('hex')});
  lines.push('Логин: '+login+'\nПароль: '+password+'\n');
}
await writeFile(join(directory,'accounts.json'),JSON.stringify(accounts),{mode:0o600,flag:'wx'});
await writeFile(join(directory,'logins.txt'),lines.join('\n'),{mode:0o600,flag:'wx'});
console.log('Екі аккаунт дайын.');
