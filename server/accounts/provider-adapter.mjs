// Server-only adapter; no credential is returned in a browser response.
const ALLOWED = new Set(['adigunspice_begin_challenge','adigunspice_cancel_challenge','adigunspice_finish_challenge','adigunspice_guest_trial_status','adigunspice_account_rate_limit','adigunspice_issue_ui_session','adigunspice_read_ui_session','adigunspice_revoke_ui_session']);
export function productServerEnvironment({providerURL, publicKey, accountSecret, workerProof, fetcher=fetch}) {
  let provider;try { provider=new URL(providerURL); } catch { throw Error('PRODUCT_ACCOUNT_SERVER_CONFIGURATION_REQUIRED'); }
  if (provider.protocol!=='https:' || provider.origin!==providerURL || provider.username || provider.password || !/^[a-z0-9-]+\.supabase\.co$/.test(provider.hostname) || typeof publicKey !== 'string' || !publicKey ||
    !/^[a-f0-9]{72}$/.test(accountSecret || '') || !/^[a-f0-9]{72}$/.test(workerProof || ''))
    throw Error('PRODUCT_ACCOUNT_SERVER_CONFIGURATION_REQUIRED');
  const PROVIDER=provider.origin;
  async function rpc(name, data, token) {
    if (!ALLOWED.has(name)) throw Error('PRODUCT_ACCOUNT_RPC_NOT_ALLOWED');
    const response=await fetcher(PROVIDER+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:publicKey,'Content-Type':'application/json','Content-Profile':'public',...(token?{Authorization:'Bearer '+token}:{})},
      body:JSON.stringify({...data,worker_proof:workerProof}),redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('PRODUCT_ACCOUNT_PROVIDER_UNAVAILABLE');
    return response.json();
  }
  return {SUPABASE_URL:PROVIDER,SUPABASE_PUBLISHABLE_KEY:publicKey,ACCOUNT_SECRET:accountSecret,ACCOUNT_RPC_PROOF:workerProof,
    ACCOUNT_LIMITER:{async limit({key}){return {success:(await rpc('adigunspice_account_rate_limit',{bucket_name:key}))===true};}},
    ACCOUNT_CHALLENGES:{
      begin:(key,mode,email,passwordProof)=>rpc('adigunspice_begin_challenge',{challenge_key:key,challenge_mode:mode,email_address:email,password_proof:passwordProof}),
      cancel:key=>rpc('adigunspice_cancel_challenge',{challenge_key:key}),
      finish:(key,sessionKey,token)=>rpc('adigunspice_finish_challenge',{challenge_key:key,session_key:sessionKey},token)},
    ACCOUNT_SESSIONS:{issue:(key,token)=>rpc('adigunspice_issue_ui_session',{session_key:key},token),
      read:key=>rpc('adigunspice_read_ui_session',{session_key:key}),
      revoke:key=>rpc('adigunspice_revoke_ui_session',{session_key:key})},
    GUEST_TRIALS:{read:key=>rpc('adigunspice_guest_trial_status',{installation_key:key,allow_start:false}),
      claim:key=>rpc('adigunspice_guest_trial_status',{installation_key:key,allow_start:true})}};
}
