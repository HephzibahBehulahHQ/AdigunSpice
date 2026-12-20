import {captureAccountWorkspace,restoreAccountWorkspace,type AccountWorkspaceCheckpoint} from '../state/circuit';
import {disposeForAccountBoundary} from '../state/sim';
import {boundTabs,handleOfTab,bindTab,type TabHandle} from '../web/tabHandles';
import {privateIdentity,privateScope,freezeNativePrivacy,acknowledgeNativeDisposal} from './runtime';
export interface NativePrivateCheckpoint {version:1;owner:string|null;sourceNonce:string;guestClaim?:{owner:string;sourceNonce:string};workspace:AccountWorkspaceCheckpoint;handles:{tab:number;value:TabHandle}[];storage:ReturnType<NonNullable<ReturnType<typeof privateScope>>['exportStorage']>&{databaseState?:unknown[]}}
export interface NativePrivateBridge {readonly version:1;readonly nonce:string;readonly owner:string|null;readonly active:boolean;allowDisposal(expectedOwner:string|null):void;freezeAndCheckpoint(expectedOwner:string|null):Promise<NativePrivateCheckpoint>;restore(expectedOwner:string|null,checkpoint:NativePrivateCheckpoint):void}
declare global {interface Window {__adigunSpicePrivateWorkspace?:NativePrivateBridge}}
/** Same-origin native codec bridge; no arbitrary command, provider token or remote mutation API. */
export function installNativeAccountBridge(){
 const scope=privateScope(),identity=privateIdentity();if(!scope||!identity)return;
 const nonce=new URLSearchParams(location.search).get('hbNonce')??'';
 let checkpoint:Promise<NativePrivateCheckpoint>|null=null;let checkpointReady=false;
 const verify=(owner:string|null)=>{if(owner!==identity.owner||!scope.active)throw Error('Private native owner changed');};
 const bridge:NativePrivateBridge=Object.freeze({version:1,nonce,owner:identity.owner,get active(){return scope.active;},
  allowDisposal(owner:string|null){if(owner!==identity.owner||!checkpointReady)throw Error('Private native checkpoint not retained');acknowledgeNativeDisposal();},
  async freezeAndCheckpoint(owner:string|null){
    if(owner!==identity.owner)throw Error('Private native owner changed');
    if(checkpoint)return structuredClone(await checkpoint);
    verify(owner);
    // Capture every real native tab/undo/geometry and its actual file handle before disposing the realm.
    const next:NativePrivateCheckpoint={version:1 as const,owner:identity.owner,sourceNonce:nonce,workspace:captureAccountWorkspace(),handles:boundTabs().map(tab=>({tab,value:handleOfTab(tab)!})),storage:scope.exportStorage()};
    const app=document.getElementById('app');if(app){app.hidden=true;app.inert=true;}
    scope.freezeWrites();disposeForAccountBoundary();
    checkpoint=(async()=>{try{if(identity.owner===null)next.storage={...next.storage,databaseState:await scope.exportDatabases()};const copy=structuredClone(next);checkpointReady=true;return copy;}finally{freezeNativePrivacy();}})();
    return checkpoint;
  },
  restore(owner:string|null,next:NativePrivateCheckpoint){verify(owner);if(next?.version!==1||(next.owner!==owner&&!(next.owner===null&&next.guestClaim?.owner===owner&&next.guestClaim.sourceNonce===next.sourceNonce)))throw Error('Invalid private native checkpoint');restoreAccountWorkspace(next.workspace);for(const saved of next.handles)bindTab(saved.tab,saved.value);}
 });
 Object.defineProperty(window,'__adigunSpicePrivateWorkspace',{value:bridge,configurable:false,writable:false});
 window.addEventListener('adigunspice:private-expired',()=>{
  if(scope.active){void bridge.freezeAndCheckpoint(identity.owner).catch(()=>freezeNativePrivacy());}
  parent.postMessage({type:'adigunspice:private-expired',nonce,owner:identity.owner},location.origin);
 });
 parent.postMessage({type:'adigunspice:private-ready',nonce,owner:identity.owner},location.origin);
}
