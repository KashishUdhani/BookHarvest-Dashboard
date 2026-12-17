import {useCallback,useEffect,useState} from 'react'
import './App.css'
import './AdminDashboard.css'
import './portal.css'
import ServiceAgreementForm from './components/ServiceAgreementForm'
import Transition from './components/Transition'
import Dashboard from './components/Dashboard/Dashboard'
import AdminDashboard from './components/AdminDashborad'
import BookCatalog from './components/BookCatalog'
import {loadRecords,record} from './lib/records'
import {persistPartners} from './services/partnerService'

export default function App(){
  const [partners,setPartners]=useState(loadRecords)
  const [route,setRoute]=useState(location.hash)
  const [grade,setGrade]=useState('')
  const [previous,setPrevious]=useState('#/partner')
  const [active,setActive]=useState(()=>sessionStorage.getItem('bh-selection')||'')
  const partner=partners.find(p=>String(p.id)===active)
  useEffect(()=>{
    const change=()=>{setRoute(location.hash);window.scrollTo(0,0)}
    window.addEventListener('hashchange',change)
    return ()=>window.removeEventListener('hashchange',change)
  },[])
  function save(next){
    try{persistPartners(next);setPartners(next);return true}
    catch{alert('Could not save changes. Check browser storage and try again.');return false}
  }
  function update(p,patch,title){
    const now=new Date()
    const activities=title?[{id:crypto.randomUUID(),title,date:now.toLocaleString()},...p.activities]:p.activities
    return save(partners.map(item=>item.id===p.id?{...item,...patch,activities,lastUpdated:now.toLocaleDateString()}:item))
  }
  function choose(id){
    setActive(String(id));sessionStorage.setItem('bh-selection',String(id))
  }
  function preview(id){choose(id);location.hash='#/partner'}
  function catalog(span=''){setGrade(span);setPrevious(route||'#/partner');location.hash='#/catalog'}
  const finish=useCallback(()=>{location.hash='#/partner'},[])
  const admin=route==='#/admin'
  const showCatalog=route==='#/catalog'
  const adding=route==='#/add'
  return <>
    <nav className="bh-nav" aria-label="Portal view">
      <strong>Book Harvest</strong>
      <a href="#/partner" aria-current={!admin&&!showCatalog&&!adding?'page':undefined}>Partner Portal</a>
      <a href="#/admin" aria-current={admin||adding?'page':undefined}>Admin Dashboard</a>
      <button aria-current={showCatalog?'page':undefined} onClick={()=>!showCatalog&&catalog()}>Book Catalog</button>
      <span>Demo · Sample data</span>
      {!admin&&!showCatalog&&!adding&&<select aria-label="Preview organization" value={partner?active:''} onChange={e=>preview(e.target.value)}>
        <option value="">New application</option>
        {partners.map(p=><option key={p.id} value={p.id}>{p.organization}</option>)}
      </select>}
    </nav>
    {showCatalog?<BookCatalog initialGrade={grade} partner={grade&&partner?record(partner):null} onBack={()=>{location.hash=previous}}/>:
      admin?<AdminDashboard partners={partners} update={update} preview={preview} remove={p=>{
        if(confirm('Remove '+p.organization+' and its records?')&&save(partners.filter(a=>a.id!==p.id))){
          if(partner===p)choose('')
          return true
        }
      }}/>:
      adding||!partner?<ServiceAgreementForm key={route} onComplete={p=>{
        if(!save([p,...partners]))return
        if(adding)location.hash='#/admin'
        else{choose(p.id);location.hash='#/submitted'}
      }}/>:
      route==='#/submitted'?<Transition onFinish={finish}/>:
      <Dashboard key={partner.id} partner={partner} update={update} catalog={catalog}/>}
  </>
}
