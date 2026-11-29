'use client';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';

export interface BotanicalRecord {
  id:string; scientificName:string; status:string; fallback:boolean; preset:string; href:string; study?:string;
}

export default function BotanicalCatalogue({records,statuses}:{records:BotanicalRecord[];statuses:string[]}) {
  const params=useSearchParams();
  const query=(params.get('q')??'').trim().toLowerCase();
  const status=params.get('status')??'';
  const matches=records.filter(e=>(!status||e.status===status)&&e.scientificName.toLowerCase().includes(query));
  const pageSize=25, pages=Math.max(1,Math.ceil(matches.length/pageSize));
  const page=Math.min(pages,Math.max(1,Math.floor(Number(params.get('page')))||1));
  const pageLink=(n:number)=>'/lab/catalogue?'+new URLSearchParams({q:query,status,page:String(n)});
  return <main className="forest-app atelier-app"><header className="forest-header"><Link href="/lab">← Tree Atelier</Link></header>
    <section style={{maxWidth:800,margin:'auto',padding:20}}><h1>Botanical review catalogue</h1>
      <form action="/lab/catalogue"><label>Scientific name <input name="q" defaultValue={query}/></label>{' '}
        <label>Review status <select name="status" defaultValue={status}><option value="">All statuses</option>
          {statuses.map(s=><option key={s}>{s}</option>)}</select></label>{' '}<button>Filter</button></form>
      <p>{matches.length} of {records.length} catalogue records</p>
      <ul>{matches.slice((page-1)*pageSize,page*pageSize).map(e=>{
        return <li key={e.id} style={{paddingBottom:10}}><i>{e.scientificName}</i> · {e.status}<br/>
          {e.study&&<><Link prefetch={false} href={e.study}>Open botanical study</Link>{' · '}</>}
          <Link prefetch={false} href={e.href}>{e.fallback?'Shared catalogue fallback':'Catalogue preset'} · {e.preset}</Link></li>;
      })}</ul>
      <nav aria-label="Catalogue pages">{page>1&&<Link href={pageLink(page-1)}>Previous</Link>} Page {page} of {pages} {page<pages&&<Link href={pageLink(page+1)}>Next</Link>}</nav>
    </section></main>;
}
