export interface NativeOwner {kind:'guest'|'member';owner:string|null;remainingMs:number}
export interface PrivateScope {readonly identity:string;readonly owner:string|null;readonly prefix:string;readonly local:Storage;readonly session:Storage;readonly indexedDB:IDBFactory|undefined;readonly active:boolean;ownsKey(key:unknown):boolean;logicalKey(key:unknown):string|null;dispose():void;exportStorage():{local:Record<string,string|null>;session:Record<string,string|null>;databases:string[]}}
export function resolveNativeOwner(options:{storage:Pick<Storage,'getItem'>;fetcher?:typeof fetch;now?:()=>number;signal?:AbortSignal}):Promise<NativeOwner>;
export function createPrivateScope(options:{owner:string|null;guestId?:string;local:Storage;session:Storage;indexedDB?:IDBFactory}):PrivateScope;
export function installScopeGlobals(target:Window,scope:PrivateScope):()=>void;
