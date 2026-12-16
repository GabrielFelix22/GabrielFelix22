export const day=d=>d.toISOString().slice(0,10);
const dateNum=d=>Date.parse(d+'T00:00:00Z')/86400000;
export function summarize(days,today){
 const map=new Map(days.map(d=>[d.date,d.count])),sorted=[...map].sort(([a],[b])=>a.localeCompare(b));
 let longest=0,longestStart=null,longestEnd=null,n=0,start=null,prior=null;
 for(const [date,count] of sorted){if(count>0){if(prior===null||dateNum(date)!==dateNum(prior)+1||n===0){start=date;n=0}n++;if(n>longest){longest=n;longestStart=start;longestEnd=date}}else n=0;prior=date}
 let d=new Date(today+'T00:00:00Z');if(!(map.get(day(d))>0))d.setUTCDate(d.getUTCDate()-1);
 let current=0;while(map.get(day(d))>0){current++;d.setUTCDate(d.getUTCDate()-1)}
 return {current,longest,longestStart,longestEnd}
}
export function percentage(bytes){
 const full=Object.entries(bytes).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);const list=full.slice(0,6);if(full.length>6)list.push(['Outras',full.slice(6).reduce((n,x)=>n+x[1],0)]);
 const sum=list.reduce((n,x)=>n+x[1],0);if(!sum)return [];
 const result=list.map(([name,v])=>({name,percent:Math.floor(v*100/sum),rest:v*100/sum%1}));
 let left=100-result.reduce((n,x)=>n+x.percent,0);for(const x of [...result].sort((a,b)=>b.rest-a.rest).slice(0,left))x.percent++;
 return result.filter(v=>v.percent>0).map(({name,percent})=>({name,percent}))
}
