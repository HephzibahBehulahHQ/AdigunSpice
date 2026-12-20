// Resolve the real provider owner and isolate every native private store before loading the App.
import {IS_WEB_APP} from './web/mode';
import {initializeNativePrivacy,showNativePrivacyFailure} from './accounts/runtime';
async function start(){
 try{
  if(IS_WEB_APP)await initializeNativePrivacy();
  await import('./start');
 }catch(error){
  console.error('Adigun Spice private workspace could not start',error instanceof Error?error.name:'Unavailable');
  showNativePrivacyFailure();
 }
}
void start();
