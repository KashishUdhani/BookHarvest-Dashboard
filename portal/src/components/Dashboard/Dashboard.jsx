import ProgramJourney from './ProgramJourney/ProgramJourney'
import CurrentStep from './CurrentStep'
import RecentActivity from './RecentActivity'
import ExportButtons from '../ExportButtons'
import MaterialsSummary from '../MaterialsSummary'
import {SurveyForm,EnrollmentForm} from '../Tasks'
import {record,journey,stagePatch,enrollmentPatch} from '../../lib/records'

const instructions=['Book Harvest is preparing your agreement.','Sign the agreement separately, then record its status here.','Your invoice is awaiting payment.','Enter student counts and addresses for each site.','Your materials are being prepared.','Your materials are ready for shipment.','Share your experience with Book Harvest.','Thank you for participating in Books on Break.']
export default function Dashboard({partner:p,update,catalog}){
  const data=record(p)
  const steps=journey(p).map(s=>({...s,description:instructions[s.id],actionText:s.id===1?'Mark as signed':null}))
  function submit(id,patch,{advance}){
    if(id!==p.id)return false
    if(patch.sites)return update(p,{...enrollmentPatch(p,patch.sites),...(advance?stagePatch('Materials Preparation'):{})},advance?'Enrollment submitted':'Enrollment draft saved')
    return update(p,{...patch,...stagePatch('Completed')},'Survey submitted')
  }
  return <main className="dashboard-page dashboard-visible">
    <aside className="dashboard-sidebar">
      <div className="sidebar-logo"><img src="/bookharvest-logo.png" alt="Book Harvest"/></div>
      <nav className="sidebar-navigation">
        <strong>{p.organization}</strong>
        <button className="sidebar-item active" onClick={()=>window.scrollTo(0,0)}>Dashboard</button>
        <button className="sidebar-item" onClick={()=>document.getElementById('record').scrollIntoView()}>My record</button>
        <button className="sidebar-item" onClick={()=>catalog()}>Book catalog</button>
      </nav>
    </aside>
    <section className="dashboard-content">
      <CurrentStep steps={steps} onAction={()=>update(p,stagePatch('Awaiting Payment'),'Agreement marked signed')}/>
      <ProgramJourney steps={steps}/>
      <section className="bh-tasks partner-detail-card" id="record">
        {p.currentStage==='Enrollment'?<EnrollmentForm partner={data} onUpdatePartner={submit} onBrowseSpan={catalog}/>:
         p.currentStage==='Survey'?<SurveyForm partner={data} onUpdatePartner={submit}/>:<MaterialsSummary partner={data} onBrowseSpan={catalog}/>}
        <h3>My record</h3><p>{p.primaryContact} · {p.email}</p>
        <ExportButtons partners={[data]} audience="partner"/>
      </section>
      <RecentActivity activities={p.activities.map(a=>({...a,status:'completed'}))}/>
    </section>
  </main>
}
