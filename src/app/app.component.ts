import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { forkJoin, finalize } from 'rxjs';
@Component({selector:'app-root',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./app.component.html'})
export class AppComponent {
 private http=inject(HttpClient); readonly section=signal('dashboard'); readonly loggedIn=signal(false); username=''; password=''; readonly csrf=signal(''); readonly error=signal(''); readonly message=signal(''); readonly busy=signal(false); readonly busyAction=signal(''); readonly loadingLists=signal(false); private refreshPending=false;
 readonly smtp=signal<any[]>([]);readonly templates=signal<any[]>([]);readonly jobs=signal<any[]>([]);readonly batches=signal<any[]>([]);readonly batch=signal<any|null>(null);
 readonly dashboard=signal<any>(null); readonly advanced=signal<any>(null); readonly historyResults=signal<any>(null); readonly selectedJob=signal<any>(null); historyFilter={search:'',status:'',from:'',to:'',page:1}; readonly trendDays=signal(14); currentPassword=''; newPassword=''; readonly users=signal<any[]>([]);readonly keys=signal<any[]>([]);readonly newApiKey=signal(''); readonly isAdmin=signal(false);
 keyForm={name:''}; privateKeyForm={name:''};userForm={username:'',password:'',apiCredentialId:0,isAdministrator:false};
 smtpForm:any={name:'',host:'smtp.gmail.com',port:587,username:'',password:'',fromAddress:'',fromName:'',useSsl:true,isActive:true};
 templateForm:any={name:'',subject:'',htmlBody:'',to:'',cc:'',bcc:'',isActive:true};
 email:any={smtpProfileId:0,to:'',cc:'',bcc:'',subject:'',htmlBody:'',attachments:[]};
 selectedTemplate=0; variables='{}'; verifyInput='';
 get headers(){return new HttpHeaders(this.csrf()?{'X-CSRF-TOKEN':this.csrf()}:{});}
 initAuth(){this.http.get<{token:string}>('/api/auth/csrf').subscribe({next:r=>{this.csrf.set(r.token);this.http.get<{username:string}>('/api/auth/me').subscribe({next:u=>{this.username=u.username;this.loggedIn.set(true);this.refresh();this.loadManagement();this.loadAdvanced();},error:()=>this.loggedIn.set(false)});},error:e=>this.error.set(e.message)});}
 login(){this.error.set('');this.busy.set(true);this.http.post<{username:string}>('/api/auth/login',{username:this.username,password:this.password},{headers:this.headers}).subscribe({next:u=>{this.busy.set(false);this.password='';this.username=u.username;this.loggedIn.set(true);this.initAuth();},error:e=>{this.busy.set(false);this.error.set('Invalid username or password, or a connection error.');}});}
 logout(){this.http.post('/api/auth/logout',{}, {headers:this.headers}).subscribe({next:()=>{this.loggedIn.set(false);this.username='';this.smtp.set([]);this.templates.set([]);this.jobs.set([]);this.batches.set([]);this.dashboard.set(null);this.advanced.set(null);this.historyResults.set(null);this.users.set([]);this.keys.set([]);this.newApiKey.set('');this.isAdmin.set(false);this.initAuth();},error:e=>this.error.set(e.message)});}
 call(method:string,path:string,body?:any,done?:(v:any)=>void,action='Processing'){
  if(this.busy())return;
  this.error.set('');this.message.set('');this.busy.set(true);this.busyAction.set(action);
  this.http.request<any>(method,'/api'+path,{headers:this.headers,body}).pipe(finalize(()=>{this.busy.set(false);this.busyAction.set('');})).subscribe({
   next:r=>{if(done)done(r);else this.message.set('Operation completed');},
   error:e=>{if(e.status===401){this.loggedIn.set(false);this.error.set('Session expired. Please sign in again.');return;}this.error.set(typeof e.error==='string'?e.error:(e.error?.error||e.message||'Error processing request'));}
  });
 }
 refresh(){
  if(!this.loggedIn())return; if(this.loadingLists()){this.refreshPending=true;return;}
  this.loadingLists.set(true);
  forkJoin({smtp:this.http.get<any[]>('/api/smtp'),templates:this.http.get<any[]>('/api/templates'),jobs:this.http.get<any[]>('/api/emails'),batches:this.http.get<any[]>('/api/verify/batches'),dashboard:this.http.get<any>('/api/dashboard')})
   .pipe(finalize(()=>{this.loadingLists.set(false);if(this.refreshPending){this.refreshPending=false;this.refresh();}})).subscribe({
    next:r=>{this.smtp.set(r.smtp);this.templates.set(r.templates);this.jobs.set(r.jobs);this.batches.set(r.batches);this.dashboard.set(r.dashboard);this.loadAdvanced();if(this.section()==='history')this.loadHistory();},
    error:e=>{if(e.status===401)this.loggedIn.set(false);this.error.set(e.error?.error||e.message||'Unable to refresh lists');}
   });
 }
 navigate(s:string){this.section.set(s);this.error.set('');if(s==='users'||s==='keys')this.loadManagement();else if(s==='history')this.loadHistory();else if(s==='dashboard')this.loadAdvanced();else if(s!=='security')this.refresh();}
 loadAdvanced(){this.http.get<any>('/api/dashboard/advanced?days='+this.trendDays()).subscribe({next:r=>this.advanced.set(r),error:e=>this.error.set(e.error?.error||e.message)});}
 loadHistory(){const f=this.historyFilter;const params=new URLSearchParams({page:String(f.page),pageSize:'25'});if(f.search.trim())params.set('search',f.search.trim());if(f.status)params.set('status',f.status);if(f.from)params.set('from',f.from);if(f.to)params.set('to',f.to);this.http.get<any>('/api/emails/search?'+params).subscribe({next:r=>this.historyResults.set(r),error:e=>this.error.set(e.error?.error||e.message)});}
 filterHistory(){this.historyFilter.page=1;this.loadHistory();}
 historyPage(delta:number){this.historyFilter.page=Math.max(1,this.historyFilter.page+delta);this.loadHistory();}
 showJob(id:string){this.http.get<any>('/api/emails/'+id).subscribe({next:r=>this.selectedJob.set(r),error:e=>this.error.set(e.message)});}
 changePassword(){if(this.newPassword.length<12){this.error.set('Password must be at least 12 characters long');return;}this.call('POST','/my/change-password',{currentPassword:this.currentPassword,newPassword:this.newPassword},()=>{this.currentPassword='';this.newPassword='';this.loggedIn.set(false);this.message.set('Password updated. Please sign in again.');this.initAuth();},'Updating password...');}
 maxTrend(){return Math.max(1,...(this.advanced()?.series||[]).map((x:any)=>x.total));}
 percent(n:number){return Math.max(0,Math.min(100,Math.round(100*n/this.maxTrend())));}
  loadManagement(){this.http.get<any[]>('/api/manage/keys').subscribe({next:k=>{this.isAdmin.set(true);this.keys.set(k);this.http.get<any[]>('/api/manage/users').subscribe({next:u=>this.users.set(u),error:e=>this.error.set(e.message)});},error:e=>{if(e.status===403||e.status===401)this.isAdmin.set(false);}});}
 createPrivateKey(){this.call('POST','/my/key',this.privateKeyForm,r=>{this.newApiKey.set(r.apiKey);this.privateKeyForm={name:''};this.message.set('New workspace created and assigned to your account. Copy the key now.');this.refresh();this.loadManagement();},'Generating personal key...');}
 createKey(){this.call('POST','/manage/keys',this.keyForm,r=>{this.newApiKey.set(r.apiKey);this.keyForm={name:''};this.message.set('Key generated. Copy it now; it will not be shown again.');this.loadManagement();},'Generating API key...');}
 updateKey(k:any){this.call('PUT','/manage/keys/'+k.id,{name:k.name,enabled:k.enabled},()=>{this.message.set('API key updated');this.loadManagement();},'Updating key...');}
 createUser(){this.call('POST','/manage/users',this.userForm,()=>{this.userForm={username:'',password:'',apiCredentialId:0,isAdministrator:false};this.message.set('User created');this.loadManagement();},'Creating user...');}
 updateUser(u:any){this.call('PUT','/manage/users/'+u.id,{apiCredentialId:u.apiCredentialId,enabled:u.enabled,isAdministrator:u.isAdministrator,newPassword:u.newPassword||null},()=>{u.newPassword='';this.message.set('User updated');this.loadManagement();},'Updating user...');}

 saveSmtp(){const id=this.smtpForm.id;this.call(id?'PUT':'POST',id?'/smtp/'+id:'/smtp',this.smtpForm,()=>{this.smtpForm={name:'',host:'',port:587,username:'',password:'',fromAddress:'',fromName:'',useSsl:true,isActive:true};this.message.set('SMTP server saved successfully');this.refresh();},'Saving server...');}
 editSmtp(p:any){this.smtpForm={...p,password:''};this.section.set('smtp');}
 testSmtp(id:number){this.call('POST','/smtp/'+id+'/test',{},()=>this.message.set('SMTP connection successful (demo simulation)'),'Testing connection...');}
 deleteSmtp(id:number){if(confirm('Delete SMTP server?'))this.call('DELETE','/smtp/'+id,{},()=>{this.message.set('Server deleted');this.refresh();},'Deleting server...');}
 saveTemplate(){const id=this.templateForm.id;this.call(id?'PUT':'POST',id?'/templates/'+id:'/templates',this.templateForm,()=>{this.templateForm={name:'',subject:'',htmlBody:'',to:'',cc:'',bcc:'',isActive:true};this.message.set('Template saved successfully');this.refresh();},'Saving template...');}
 editTemplate(t:any){this.templateForm={...t};this.section.set('templates');}
 deleteTemplate(id:number){if(confirm('Delete template?'))this.call('DELETE','/templates/'+id,{},()=>{this.message.set('Template deleted');this.refresh();},'Deleting template...');}
 addresses(s:string){return s.split(/[;,\n]/).map(x=>x.trim()).filter(Boolean);}
 async attach(e:Event){const files=(e.target as HTMLInputElement).files;if(!files)return;for(const file of Array.from(files)){if(file.size>10000000){this.error.set('Maximum 10 MB per file');return;}const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);});this.email.attachments.push({fileName:file.name,contentType:file.type||'application/octet-stream',contentBase64:data});}}
 send(){const body={...this.email,to:this.addresses(this.email.to),cc:this.addresses(this.email.cc),bcc:this.addresses(this.email.bcc)};if(this.selectedTemplate){let vars:any={};try{vars=JSON.parse(this.variables);}catch{this.error.set('Invalid JSON variables');return;}this.call('POST','/emails/send-template',{smtpProfileId:body.smtpProfileId,templateId:+this.selectedTemplate,variables:vars,to:body.to.length?body.to:null,cc:body.cc.length?body.cc:null,bcc:body.bcc.length?body.bcc:null,attachments:body.attachments},()=>{this.message.set('Email queued (simulation only)');this.refresh();},'Adding to queue...');}else this.call('POST','/emails/send',body,()=>{this.message.set('Email queued (simulation only)');this.refresh();},'Adding to queue...');}
 verify(){const emails=this.verifyInput.split(/[;,\n\r\t ]/).map(x=>x.trim()).filter(Boolean);this.call('POST','/verify/batch',{emails},r=>{this.message.set(`Batch ${r.id} created`);this.loadBatch(r.id);this.refresh();},'Verifying emails (simulation)...');}
 loadBatch(id:string){this.http.get<any>('/api/verify/batches/'+id).subscribe({next:r=>{this.batch.set(r);this.section.set('verify');},error:e=>this.error.set(e.message)});}
 downloadBatch(id:string){this.http.get('/api/verify/batches/'+id+'/csv',{headers:this.headers,responseType:'blob'}).subscribe({next:blob=>{const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='verification-'+id+'.csv';a.click();URL.revokeObjectURL(url);},error:e=>this.error.set(e.message)});}
 retry(id:string){this.call('POST','/emails/'+id+'/retry',{},()=>{this.message.set('Retry requested (simulation)');this.refresh();},'Retrying email...');}
 constructor(){this.initAuth();}
}
