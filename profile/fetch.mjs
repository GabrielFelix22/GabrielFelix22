import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {summarize,percentage,day} from './metrics.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const cfg=JSON.parse(await fs.readFile(path.join(dir,'config.json'),'utf8'));
const token=process.env.GITHUB_TOKEN;
if(!token){console.log('GITHUB_TOKEN ausente; métricas existentes serão preservadas.');process.exit(0)}
const api='https://api.github.com';
const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'gabriel-profile-cards'};
async function request(route,options={}){
 const r=await fetch(api+route,{...options,headers:{...headers,...options.headers},signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw new Error('GitHub API: HTTP '+r.status+' em '+route.split('?')[0]);
 return r.json()
}
async function gql(query,variables){const r=await request('/graphql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables})});if(r.errors?.length||!r.data?.user)throw new Error('GraphQL indisponível: '+(r.errors?.map(x=>x.message).join('; ')??'usuário não encontrado'));return r.data.user}
const username=cfg.username,login=encodeURIComponent(username);
const profile=await request('/users/'+login);
const repoList=[];
for(let page=1;;page++){let list=await request('/users/'+login+'/repos?type=owner&per_page=100&page='+page);repoList.push(...list.filter(r=>!r.private));if(list.length<100)break}
const own=repoList.filter(r=>!r.fork),languageBytes={};
for(const repo of own){if(repo.name===username)continue;const languages=await request('/repos/'+login+'/'+encodeURIComponent(repo.name)+'/languages');for(const [name,count] of Object.entries(languages))languageBytes[name]=(languageBytes[name]??0)+count}
const now=new Date(),end=day(now),startYear=new Date(profile.created_at).getUTCFullYear();
const stats={commits:null,prs:null,issues:null,stars:own.reduce((n,r)=>n+r.stargazers_count,0),repos:repoList.length,followers:profile.followers};
let calendar=[],all=[],total=null,streak=null,contributionsAvailable=false;
try{
 let counts={commits:0,prs:0,issues:0};
 for(let year=startYear;year<=now.getUTCFullYear();year++){
  const from=year===startYear?profile.created_at:year+'-01-01T00:00:00Z';
  const to=year===now.getUTCFullYear()?now.toISOString():year+'-12-31T23:59:59Z';
  const u=await gql(`query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`,{login:username,from,to});
  const c=u.contributionsCollection;
  counts.commits+=c.totalCommitContributions;counts.prs+=c.totalPullRequestContributions;counts.issues+=c.totalIssueContributions;
  all.push(...c.contributionCalendar.weeks.flatMap(w=>w.contributionDays).filter(d=>d.date>=from.slice(0,10)&&d.date<=to.slice(0,10)).map(d=>({date:d.date,count:d.contributionCount})));
 }
 Object.assign(stats,counts);
 all=[...new Map(all.map(d=>[d.date,d])).values()].sort((a,b)=>a.date.localeCompare(b.date));
 total=all.reduce((n,d)=>n+d.count,0);streak=summarize(all,end);
 const first=new Date(now);first.setUTCDate(first.getUTCDate()-364);const map=new Map(all.map(d=>[d.date,d.count]));
 for(let d=new Date(day(first)+'T00:00:00Z');day(d)<=end;d.setUTCDate(d.getUTCDate()+1)){const date=day(d);calendar.push({date,count:map.get(date)??0})}
 contributionsAvailable=true;
}catch(e){console.warn('Contribuições não disponíveis com o token atual: '+e.message)}
const file=path.join(dir,'data/github.json');
let previous=null;try{previous=JSON.parse(await fs.readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
if(!contributionsAvailable&&previous?.calendar?.length){throw new Error('Coleta parcial: preservando último conjunto completo de métricas.')}
const result={updated:end,stats,languages:percentage(languageBytes),calendar,total,streak};
await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,JSON.stringify(result,null,2)+'\n');
console.log('Métricas públicas coletadas; contribuições '+(contributionsAvailable?'disponíveis':'indisponíveis'));
