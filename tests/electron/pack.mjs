import {packager} from '@electron/packager';
import {fileURLToPath} from 'url';
const ICI=fileURLToPath(new URL('../../bureau',import.meta.url));
console.log(await packager({dir:ICI+'/app',out:process.env.SORTIE||'sortie',name:'Etabli PoE2',platform:'win32',arch:'x64',electronVersion:process.env.ELECTRON_V||'45.8.2',electronZipDir:process.env.ELECTRON_ZIP||process.cwd(),asar:false,prune:false,icon:ICI+'/icone.ico',appCopyright:'Liargo',win32metadata:{CompanyName:'Liargo',FileDescription:"L'Établi PoE2",ProductName:"L'Établi PoE2"},overwrite:true,quiet:true}));
