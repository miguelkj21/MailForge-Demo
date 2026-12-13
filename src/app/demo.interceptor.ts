import { HttpInterceptorFn, HttpResponse, HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';

// Public, browser-only demonstration. No backend, storage or external requests.
type RecordItem = {[key:string]:any};
const now = new Date();
const date = (days:number) => new Date(now.getTime()-days*86400000).toISOString();
const smtp:RecordItem[] = [{id:1,name:'Marketing SMTP',host:'smtp.example.com',port:587,username:'demo@example.com',fromAddress:'hello@example.com',fromName:'MailForge Demo',useSsl:true,isActive:true}];
const templates:RecordItem[] = [{id:1,name:'Welcome Email',subject:'Welcome to {{empresa}}',htmlBody:'<h1>Hello {{nombre}}</h1><p>Thanks for joining us.</p>',to:'client@example.com',cc:'',bcc:'',isActive:true}];
const jobs:RecordItem[] = Array.from({length:35},(_,i)=>({id:`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`,to:`client${i+1}@example.com`,cc:'',bcc:'',subject:['Welcome to MailForge','Monthly campaign','Account notification','Product update'][i%4],status:i%9===0?'Failed':i%7===0?'Queued':'Sent',attempts:i%9===0?3:1,createdUtc:date(i%30),sentUtc:i%9===0?null:date(i%30),error:i%9===0?'Simulated SMTP timeout':null}));
const batches:RecordItem[]=[{id:'10000000-0000-4000-8000-000000000001',createdUtc:date(1),count:5,results:[{address:'hello@example.com',status:'Unknown',reason:'Mailbox cannot be confirmed in demo'},{address:'sales@example.com',status:'Unknown',reason:'DNS lookup simulated'},{address:'not-an-email',status:'Invalid',reason:'Invalid format'},{address:'hello@example.com',status:'Duplicate',reason:'Duplicate in batch'},{address:'team@example.com',status:'Unknown',reason:'DNS lookup simulated'}]}];
const keys:RecordItem[]=[{id:1,name:'Demo Workspace',enabled:true,users:2,createdUtc:date(20)}];
const users:RecordItem[]=[{id:1,username:'demo',apiCredentialId:1,isAdministrator:true,enabled:true,createdUtc:date(20)},{id:2,username:'team.demo',apiCredentialId:1,isAdministrator:false,enabled:true,createdUtc:date(8)}];
let signedIn=false;let nextId=10;
const success=(body:any)=>of(new HttpResponse({status:200,body}));
const failure=(status:number,error:string)=>throwError(()=>new HttpErrorResponse({status,error:{error},statusText:error}));
const randomId=()=>`00000000-0000-4000-8000-${String(++nextId).padStart(12,'0')}`;
export const demoInterceptor:HttpInterceptorFn=(req)=>{
 const url=new URL(req.url,'https://demo.invalid');const p=url.pathname;const method=req.method;const body = (req.body ?? {}) as Record<string, any>;
 if(!p.startsWith('/api/'))return failure(404,'Demo offline: external requests disabled');
 if(p==='/api/auth/csrf')return success({token:'demo-token'});
 if(p==='/api/auth/me')return signedIn?success({username:'demo'}):failure(401,'Not signed in');
 if(p==='/api/auth/login'){if(body.username==='demo'&&body.password==='demo12345'){signedIn=true;return success({username:'demo'});}return failure(401,'Use demo / demo12345');}
 if(p==='/api/auth/logout'){signedIn=false;return success({});}
 if(!signedIn)return failure(401,'Sign in to view the demo');
 if(p==='/api/dashboard')return success({smtp:smtp.length,templates:templates.length,total:jobs.length,sent:jobs.filter(j=>j.status==='Sent').length,failed:jobs.filter(j=>j.status==='Failed').length,pending:jobs.filter(j=>j.status==='Queued').length,batches:batches.length,verified:batches.reduce((s,b)=>s+b.count,0)});
 if(p==='/api/dashboard/advanced'){const days=Math.min(90,Math.max(7,Number(url.searchParams.get('days')||14)));const series=Array.from({length:days},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(days-1-i));const day=d.toISOString().slice(0,10);const subset=jobs.filter(j=>j.createdUtc.slice(0,10)===day);return {date:day,total:subset.length,sent:subset.filter(j=>j.status==='Sent').length,failed:subset.filter(j=>j.status==='Failed').length};});return success({days,series,verification:[{status:'Unknown',count:3},{status:'Invalid',count:1},{status:'Duplicate',count:1}],recent:jobs.slice(-8).reverse()});}
 if(p==='/api/emails/search'){let results=[...jobs];const search=(url.searchParams.get('search')||'').toLowerCase();const status=url.searchParams.get('status');const from=url.searchParams.get('from');const to=url.searchParams.get('to');if(search)results=results.filter(j=>[j.to,j.subject,j.error].some(v=>String(v||'').toLowerCase().includes(search)));if(status)results=results.filter(j=>j.status===status);if(from)results=results.filter(j=>j.createdUtc.slice(0,10)>=from);if(to)results=results.filter(j=>j.createdUtc.slice(0,10)<=to);results.reverse();const page=Math.max(1,Number(url.searchParams.get('page')||1));const pageSize=25;return success({items:results.slice((page-1)*pageSize,page*pageSize),total:results.length,page,pageSize});}
 if(p==='/api/smtp'&&method==='GET')return success([...smtp]);
 if(p==='/api/templates'&&method==='GET')return success([...templates]);
 if(p==='/api/emails'&&method==='GET')return success([...jobs].reverse());
 if(p==='/api/verify/batches'&&method==='GET')return success(batches.map(b=>({id:b.id,count:b.count,createdUtc:b.createdUtc})));
 if(p==='/api/manage/keys'&&method==='GET')return success([...keys]);
 if(p==='/api/manage/users'&&method==='GET')return success([...users]);
 if(p==='/api/smtp'&&method==='POST'){const r={...body,id:++nextId,password:undefined};smtp.push(r);return success({id:r.id});}
 if(p==='/api/templates'&&method==='POST'){const r={...body,id:++nextId};templates.push(r);return success(r);}
 if(p==='/api/manage/keys'&&method==='POST'){const r={id:++nextId,name:body.name||'New workspace',enabled:true,users:0,createdUtc:date(0)};keys.push(r);return success({apiKey:'DEMO-ONLY-NOT-A-REAL-KEY',id:r.id});}
 if(p==='/api/my/key'&&method==='POST')return success({apiKey:'DEMO-ONLY-NOT-A-REAL-KEY'});
 if(p==='/api/manage/users'&&method==='POST'){const r={id:++nextId,username:body.username,apiCredentialId:body.apiCredentialId,isAdministrator:body.isAdministrator,enabled:true,createdUtc:date(0)};users.push(r);return success(r);}
 if(p==='/api/my/change-password')return success({message:'Simulated password change'});
 const resource=p.match(/^\/api\/(smtp|templates|manage\/keys|manage\/users)\/(\d+)(?:\/(test))?$/);
 if(resource){const group=resource[1];const arr=group==='smtp'?smtp:group==='templates'?templates:group==='manage/keys'?keys:users;const i=arr.findIndex(x=>x.id===Number(resource[2]));if(i<0)return failure(404,'Not found');if(resource[3]==='test')return success({success:true,demo:true});if(method==='DELETE'){arr.splice(i,1);return success({});}if(method==='PUT'){arr[i]={...arr[i],...body};return success(arr[i]);}}
 if(p==='/api/emails/send'||p==='/api/emails/send-template'){const template=templates.find(t=>t.id===Number(body.templateId));const r={id:randomId(),to:(body.to||[]).join('; ')||template?.to||'',cc:(body.cc||[]).join('; '),bcc:(body.bcc||[]).join('; '),subject:body.subject||template?.subject||'Demo email',status:'Queued',attempts:0,createdUtc:date(0),sentUtc:null,error:null};jobs.push(r);return success({id:r.id,status:r.status,demo:true});}
 const email=p.match(/^\/api\/emails\/([^/]+)(?:\/(retry))?$/);if(email){const job=jobs.find(j=>j.id===email[1]);if(!job)return failure(404,'Not found');if(email[2]){job.status='Queued';job.error=null;return success(job);}return success(job);}
 if(p==='/api/verify/batch'&&method==='POST'){const seen=new Set<string>();const results=(body.emails||[]).map((v:string)=>{const address=v.trim();const duplicate=seen.has(address.toLowerCase());seen.add(address.toLowerCase());const valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address);return {address,status:duplicate?'Duplicate':valid?'Unknown':'Invalid',reason:duplicate?'Duplicate in batch':valid?'DNS and mailbox checks are simulated':'Invalid email format'};});const r={id:randomId(),createdUtc:date(0),count:results.length,results};batches.unshift(r);return success({id:r.id,count:r.count});}
 const batch=p.match(/^\/api\/verify\/batches\/([^/]+)(?:\/(csv))?$/);if(batch){const b=batches.find(x=>x.id===batch[1]);if(!b)return failure(404,'Not found');if(batch[2]){const csv='Address,Status,Reason\n'+b.results.map((r:any)=>[r.address,r.status,r.reason].map((x:string)=>'"'+x.replace(/"/g,'""')+'"').join(',')).join('\n');return success(new Blob([csv],{type:'text/csv'}));}return success(b);}
 return failure(404,'This action is not available in the public demo');
};
