import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import {start,move,bot,view} from './engine.mjs';
const url=Deno.env.get('SUPABASE_URL')!, key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db=createClient(url,key,{auth:{persistSession:false}});
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'Content-Type':'application/json'}});
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 if(req.method!=='POST')return reply({error:'POST required'},405);
 try{
 const token=req.headers.get('Authorization')?.replace(/^Bearer /i,'');
 if(!token)return reply({error:'Sign in required'},401);
 const {data:{user},error:authError}=await db.auth.getUser(token);
 if(authError||!user)return reply({error:'Invalid session'},401);
 const uid=user.id; const {op,code:input,name,action}=await req.json();
 let code=String(input||'').toUpperCase();
 const cleanName=String(name||'Player').trim().slice(0,24)||'Player';
 const result=(r:any,p:number)=>({code,p,names:r.names,g:r.g?view(r.g,p):null});
 if(op==='create'){
 code=Array.from(crypto.getRandomValues(new Uint8Array(5)),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
 const r={members:[uid],names:[cleanName],g:null};
 const {error}=await db.from('kout_rooms').insert({code,state:r}); if(error)throw Error('Could not create room');return reply(result(r,0));
 }
 if(!/^[A-F0-9]{10}$/.test(code))throw Error('Invalid room code');
 for(let attempt=0;attempt<6;attempt++){
 const {data:row,error}=await db.from('kout_rooms').select('state,revision').eq('code',code).maybeSingle();
 if(error||!row)throw Error('Room not found');
 const r=row.state;let p=r.members.indexOf(uid);
 if(op==='join'){
 if(p>=0)return reply(result(r,p));
 if(r.members.length>=4)throw Error('Room full');
 p=r.members.length;r.members.push(uid);r.names.push(cleanName);
 if(r.members.length===4)r.g=start(r.names,Math.floor(Math.random()*4));
 }else{
 if(p<0)return reply({error:'Not a member'},403);
 if(op==='get')return reply({...result(r,p),revision:row.revision});
 if(!r.g)throw Error('Waiting for players');
 if(op==='move'){
 if(action?.revision!==row.revision)throw Error('Game changed; try again');
 if(['bid','trump','play'].includes(r.g.phase)&&Date.now()>=r.g.deadline)throw Error('Turn expired');
 move(r.g,p,action||{});
 }else if(op==='timeout'){
 if(Date.now()<r.g.deadline||!['bid','trump','play'].includes(r.g.phase))return reply({...result(r,p),revision:row.revision});
 move(r.g,r.g.turn,bot(r.g,r.g.turn));
 }else throw Error('Unknown action');
 }
 const {data:updated,error:writeError}=await db.from('kout_rooms').update({state:r,revision:row.revision+1,updated_at:new Date().toISOString()}).eq('code',code).eq('revision',row.revision).select('revision');
 if(writeError)throw Error('Could not save game');
 if(updated?.length)return reply({...result(r,p),revision:row.revision+1});
 }
 return reply({error:'Room busy; retry'},409);
 }catch(e){return reply({error:e instanceof Error?e.message:'Invalid request'},400)}
});
