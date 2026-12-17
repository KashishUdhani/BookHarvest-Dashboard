import {useState} from 'react'
import ExportButtons from './ExportButtons'
import MaterialsSummary from './MaterialsSummary'
import {journey,record,stages,stagePatch} from '../lib/records'
import {calculateMaterials} from '../lib/calc'

const filters=['All','Priority','Agreements','Awaiting Signature','Payment','Enrollment','Shipping','Survey','Completed']
function matches(p,f){
  if(f==='All')return true
  if(f==='Priority')return p.needsAttention
  if(f==='Agreements')return stages.indexOf(p.currentStage)<2
  if(f==='Payment')return p.currentStage==='Awaiting Payment'
  if(f==='Shipping')return ['Ready for Shipment','Materials Preparation'].includes(p.currentStage)
  return p.currentStage===f
}
function AdminDashboard({partners,update,remove,preview}){
  const [id,select]=useState(null)
  const [filter,setFilter]=useState('All')
  const [query,search]=useState('')
  const [overview,show]=useState(true)
  const current=partners.find(p=>p.id===id)
  const visible=partners.filter(p=>matches(p,filter)&&[p.organization,p.primaryContact,p.email,p.phone].some(s=>s?.toLowerCase().includes(query.trim().toLowerCase())))
  const books=partners.reduce((sum,p)=>sum+(p.locations?.length?calculateMaterials(record(p)).totalBooks:Math.ceil(p.studentCount*(p.studentCount>=1000?10.5:10))),0)
  function go(f){
    select(null);setFilter(f==='Overview'?'All':f);search('');show(f==='Overview');window.scrollTo(0,0)
  }
  function open(p){select(p.id);window.scrollTo(0,0)}
  const sidebar=<AdminSidebar go={go} filter={overview&&!current?'Overview':filter} books={books}/>
  if(current)return <PartnerDetails key={id} partner={current} sidebar={sidebar} preview={preview}
    save={(patch,title)=>update(current,patch,title)} onBack={()=>select(null)} remove={()=>remove(current)}/>
  return <div className="admin-dashboard-page">
    {sidebar}
    <main className="admin-main">
      {overview&&<section className="admin-top-grid">
        <OperationsOverview partners={partners} go={go} books={books}/>
        <NeedsAttention partners={partners} onSelectPartner={open} go={go}/>
      </section>}
      <PartnerPipeline all={partners} partners={visible} selectedFilter={filter} setSelectedFilter={setFilter}
        searchTerm={query} setSearchTerm={search} onSelectPartner={open}/>
    </main>
  </div>
}

function AdminSidebar({go,filter,books}) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <img
          src="/bookharvest-logo.png"
          alt="Book Harvest"
          className="admin-logo"
        />

        <div>
          <h1>Book Harvest</h1>
          <p>ADMIN</p>
        </div>
      </div>

      <nav className="admin-navigation">
        <p className="admin-navigation-label">OPERATIONS</p>
        {[['Overview','Overview','▦'],['All','Partners','♙'],['Agreements','Agreements','▤'],['Payment','Invoices','$'],['Shipping','Shipments','▱'],['Survey','Surveys','✓']].map(([key,label,icon])=>
          <button key={key} className={'admin-navigation-item '+(key===filter?'active':'')} onClick={()=>go(key)}><span aria-hidden="true">{icon}</span>{label}</button>)}
      </nav>
<div className="admin-sidebar-impact">
        <strong>{books.toLocaleString()} books</strong><p>estimated across partner records</p></div>
      <div className="admin-profile">
        <div className="admin-avatar">DP</div>

        <div>
          <strong>Danielle Price</strong>
          <p>Program Director</p>
        </div>
      </div>
    </aside>
  );
}


function OperationsOverview({partners,go,books}) {
  return (
    <section className="operations-overview-card">
      <p className="overview-date">{new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}).toUpperCase()}</p>

      <h2>Welcome, Danielle.</h2>

      <p className="overview-message">
        Partners needing attention · {partners.filter(p=>p.needsAttention).length}
      </p>

      <div className="overview-status-list">
        <div className="overview-status-row">
          <div>
            <span className="status-dot signature-dot" />
            Awaiting signature
          </div>

          <strong>{partners.filter(p=>p.currentStage==="Awaiting Signature").length}</strong>
        </div>

        <div className="overview-status-row">
          <div>
            <span className="status-dot payment-dot" />
            Outstanding invoices
          </div>

          <strong>{partners.filter(p=>p.currentStage==="Awaiting Payment").length}</strong>
        </div>

        <div className="overview-status-row">
          <div>
            <span className="status-dot enrollment-dot" />
            Pending enrollment
          </div>

          <strong>{partners.filter(p=>p.currentStage==="Enrollment").length}</strong>
        </div>

        <div className="overview-status-row">
          <div>
            <span className="status-dot shipping-dot" />
            Ready for shipment
          </div>

          <strong>{partners.filter(p=>p.currentStage==="Ready for Shipment").length}</strong>
        </div>
      </div>

      <div className="overview-bottom">
        <button className="primary-admin-button" onClick={()=>go("Priority")}>
          Review Priority Tasks
          <span>→</span>
        </button>

        <div className="overview-impact">
          <strong>{books.toLocaleString()}</strong>
          <p>estimated books</p>
        </div>
      </div>
    </section>
  );
}

function NeedsAttention({ partners, onSelectPartner,go }) {
  const attentionPartners = partners.filter(
    (partner) => partner.needsAttention,
  );

  return (
    <section className="needs-attention-card">
      <div className="section-heading-row">
        <div>
          <p className="section-eyebrow">TODAY</p>
          <h2>Needs Attention</h2>
        </div>

        <span className="attention-count">{attentionPartners.length}</span>
      </div>

      <div className="attention-list">
        {attentionPartners.slice(0, 3).map((partner) => (
          <button
            key={partner.id}
            className="attention-item"
            onClick={() => onSelectPartner(partner)}
          >
            <span className="attention-warning">!</span>

            <span className="attention-content">
              <strong>{partner.organization}</strong>
              <small>{partner.attentionMessage}</small>
            </span>

            <span className="attention-arrow">→</span>
          </button>
        ))}
      </div>

      <button className="text-button" onClick={()=>go("Priority")}>View all priority tasks</button>
    </section>
  );
}

function PartnerPipeline({ all,
  partners,
  selectedFilter,
  setSelectedFilter,
  searchTerm,
  setSearchTerm,
  onSelectPartner,
}) {
  return (
    <section className="partner-pipeline-card">
      <div className="pipeline-header">
        <div>
          <p className="section-eyebrow">PARTNER MANAGEMENT</p>
          <h2>Partner Pipeline</h2>
          <p>{partners.length} of {all.length} organizations</p>
        </div>

        <label className="partner-search">
          <span>⌕</span>

          <input
            type="text"
            placeholder="Search partners or contacts"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </label>
      </div>

      <div className="bh-actions">
        <button className="primary-admin-button" onClick={()=>location.hash='#/add'}>Add partner</button>
        <ExportButtons partners={all.map(p=>record(p,true))} audience="staff" includeNotes pdfLabel="Export all PDF" wordLabel="Export all Word"/>
      </div>

      <div className="pipeline-filters">
        {filters.map((filter) => (
          <button
            key={filter}
            className={`pipeline-filter ${
              selectedFilter === filter ? "active" : ""
            }`}
            onClick={() => setSelectedFilter(filter)}
          >
            {filter}
          </button>
        ))}
      </div>

      <div className="partner-table-wrapper">
        <table className="partner-table">
          <thead>
            <tr>
              <th>Partner Organization</th>
              <th>Current Stage</th>
              <th>Payment</th>
              <th>Sites</th>
              <th>Primary Contact</th>
              <th>Last Updated</th>
              <th aria-label="Open partner" />
            </tr>
          </thead>

          <tbody>
            {partners.map((partner) => (
              <tr key={partner.id} onClick={() => onSelectPartner(partner)}>
                <td>
                  <div className="partner-name-cell">
                    <div className="partner-table-avatar">
                      {partner.organization.charAt(0)}
                    </div>

                    <div>
                      <strong>{partner.organization}</strong>
                      <small>{partner.studentCount} expected students</small>
                    </div>
                  </div>
                </td>

                <td>
                  <StatusBadge status={partner.currentStage} />
                </td>

                <td>
                  <StatusBadge status={partner.paymentStatus} />
                </td>

                <td>{partner.sites}</td>

                <td>{partner.primaryContact}</td>

                <td>{partner.lastUpdated}</td>

                <td className="partner-row-arrow">→</td>
              </tr>
            ))}
          </tbody>
        </table>

        {partners.length === 0 && (
          <div className="empty-partners">
            <h3>No partners found</h3>
            <p>Try changing your search or selected filter.</p>
          </div>
        )}
      </div>
    </section>
  );
}

function StatusBadge({ status }) {
  const formattedStatus = status.toLowerCase().replaceAll(" ", "-");

  return (
    <span className={`admin-status-badge ${formattedStatus}`}>{status}</span>
  );
}


function PartnerDetails({ partner, onBack,save,remove,preview,sidebar }) {
  const [noteText, setNoteText] = useState("");
  const [editing,setEditing]=useState(false);
  const notes=partner.notes;

  function addNote() {
    if (!noteText.trim()) {
      return;
    }

    const newNote = {
      id: Date.now(),
      text: noteText,
      author: "Danielle",
      date: new Date().toLocaleString(),createdAt:new Date().toISOString(),
    };

    if(!save({notes:[newNote,...notes]}))return;

    setNoteText("");
  }

  return (
    <div className="admin-dashboard-page">
      {sidebar}

      <main className="partner-details-main">
        <button className="back-button" onClick={onBack}>
          ← Back to partner pipeline
        </button>

        <header className="partner-details-header">
          <div>
            <p className="section-eyebrow">PARTNER WORKSPACE</p>

            <h1>{partner.organization}</h1>

            <div className="partner-header-meta">
              <StatusBadge status={partner.currentStage} />

              <span>
                {partner.sites} sites · {partner.studentCount} students
              </span>
            </div>
          </div>

          <div className="partner-header-actions">
            <button className="secondary-admin-button" onClick={()=>setEditing(true)}>Edit Partner</button>

            <button className="primary-admin-button" onClick={()=>preview(partner.id)}>Partner Portal</button>
          </div>
        </header>

        <div className="partner-details-grid">
          {editing?<Editor p={partner} save={save} close={()=>setEditing(false)}/>:<PartnerInformation partner={partner} />}

          <QuickActions p={partner} save={save} remove={remove}/>

          <section className="partner-detail-card documents-card"><h2>Estimated materials</h2><MaterialsSummary partner={record(partner)}/>{partner.locations?.map((s,i)=><p key={i}>{s.name} · {s.address}</p>)}{partner.documents.length>0&&<details><summary>Document history</summary>{partner.documents.map(d=><p key={d.id}>{d.name} · {d.status} · {d.date}</p>)}</details>}{partner.surveyComment&&<><h3>Survey response</h3><p>{partner.surveyComment}</p></>}</section>

          <WorkflowTimeline timeline={journey(partner)} />

          <InternalNotes
            notes={notes} deleteNote={id=>{if(confirm("Delete this note?"))save({notes:notes.filter(n=>n.id!==id)})}}
            noteText={noteText}
            setNoteText={setNoteText}
            onAddNote={addNote}
          />

          <RecentPartnerActivity activities={partner.activities} />
        </div>
      </main>
    </div>
  );
}

function PartnerInformation({ partner }) {
  return (
    <section className="partner-detail-card partner-information-card">
      <div className="detail-card-header">
        <div>
          <p className="section-eyebrow">PROFILE</p>
          <h2>Partner Information</h2>
        </div>


      </div>

      <div className="partner-information-grid">
        <InformationItem
          label="Primary Contact"
          value={partner.primaryContact}
        />

        <InformationItem label="Signer title" value={partner.signerTitle||"—"}/><InformationItem label="Preferred delivery" value={partner.preferredDeliveryDate||"—"}/><InformationItem label="Payment" value={partner.paymentStatus}/><InformationItem label="Email" value={partner.email} />

        <InformationItem label="Phone" value={partner.phone} />

        <InformationItem label="Program Year" value={partner.programYear} />

        <InformationItem label="Number of Sites" value={partner.sites} />

        <InformationItem
          label="Students"
          value={partner.studentCount}
        />

        <InformationItem label="Internal Owner" value={partner.internalOwner} />

        <InformationItem
          label="Shipping Address"
          value={partner.shippingAddress}
          wide
        />
      </div>
    </section>
  );
}

function InformationItem({ label, value, wide = false }) {
  return (
    <div className={`information-item ${wide ? "wide" : ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function QuickActions({p,save,remove}){
  const position=stages.indexOf(p.currentStage)
  function move(offset){
    const stage=stages[position+offset]
    if(stage)save(stagePatch(stage),'Moved to '+stage)
  }
  return <section className="partner-detail-card quick-actions-card">
    <p className="section-eyebrow">STAFF RECORD</p>
    <h2>Quick Actions</h2>
    <ExportButtons partners={[record(p,true)]} audience="staff" includeNotes/>
    <p>Staff exports include internal notes.</p>
    <div className="quick-action-list">
      {position<stages.length-1&&<button onClick={()=>move(1)}>{position===2?'Mark payment received':'Advance to '+stages[position+1]}</button>}
      {position>0&&<button onClick={()=>move(-1)}>Back to {stages[position-1]}</button>}
      <button onClick={()=>save({needsAttention:!p.needsAttention,attentionMessage:'Staff follow-up'},'Priority updated')}>{p.needsAttention?'Clear priority':'Flag for follow-up'}</button>
      <button className="bh-danger" onClick={remove}>Remove partner</button>
    </div>
  </section>
}
function Editor({p,save,close}){
  const fields={organization:'Organization',primaryContact:'Primary contact',signerTitle:'Signer title',email:'Email',phone:'Phone',internalOwner:'Internal owner',shippingAddress:'Shipping address',preferredDeliveryDate:'Preferred delivery'}
  function submit(e){
    e.preventDefault()
    const patch=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]))
    if(!patch.organization||!patch.primaryContact)return
    if(patch.preferredDeliveryDate)patch.programYear=patch.preferredDeliveryDate.slice(0,4)
    if(save(patch,'Partner details updated'))close()
  }
  return <form className="partner-detail-card partner-information-card" onSubmit={submit}>
    <h2>Edit partner</h2>
    {Object.entries(fields).map(([name,label])=><label key={name} className="field">{label}
      <input name={name} type={name==='email'?'email':name==='preferredDeliveryDate'?'date':'text'} required={['organization','primaryContact','email'].includes(name)} defaultValue={p[name]||''}/></label>)}
    <button className="primary-admin-button">Save changes</button>
    <button type="button" className="secondary-admin-button" onClick={close}>Cancel</button>
  </form>
}

function WorkflowTimeline({ timeline }) {
  return (
    <section className="partner-detail-card timeline-card">
      <div className="detail-card-header">
        <div>
          <p className="section-eyebrow">PROGRESS</p>
          <h2>Workflow Timeline</h2>
        </div>
      </div>

      <div className="admin-timeline">
        {timeline.map((step, index) => (
          <div className="admin-timeline-step" key={step.id}>
            <div className="timeline-marker-column">
              <span className={`timeline-marker ${step.status}`}>
                {step.status === "completed" ? "✓" : index + 1}
              </span>

              {index < timeline.length - 1 && (
                <span className={`timeline-line ${step.status}`} />
              )}
            </div>

            <div className="timeline-step-content">
              <strong>{step.title}</strong>
              <span>{step.date}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function InternalNotes({ notes, deleteNote, noteText, setNoteText, onAddNote }) {
  return (
    <section className="partner-detail-card internal-notes-card">
      <div className="detail-card-header">
        <div>
          <p className="section-eyebrow">TEAM ONLY</p>
          <h2>Internal Notes</h2>
        </div>
      </div>

      <div className="add-note-area">
        <textarea
          placeholder="Add an internal note..."
          value={noteText}
          onChange={(event) => setNoteText(event.target.value)}
        />

        <button className="primary-admin-button" onClick={onAddNote}>
          Add Note
        </button>
      </div>

      <div className="notes-list">
        {notes.map((note) => (
          <article className="note-item" key={note.id}>
            <p>{note.text}</p>

            <div>
              <strong>{note.author}</strong>
              <span>{note.date}</span><button className="small-text-button" onClick={()=>deleteNote(note.id)}>Delete note</button>
            </div>
          </article>
        ))}

        {notes.length === 0 && (
          <p className="empty-message">No internal notes have been added.</p>
        )}
      </div>
    </section>
  );
}

function RecentPartnerActivity({ activities }) {
  return (
    <section className="partner-detail-card partner-activity-card">
      <div className="detail-card-header">
        <div>
          <p className="section-eyebrow">HISTORY</p>
          <h2>Recent Activity</h2>
        </div>
      </div>

      <div className="partner-activity-list">
        {activities.map((activity) => (
          <div className="partner-activity-item" key={activity.id}>
            <span className="activity-marker" />

            <div>
              <strong>{activity.title}</strong>
              <p>{activity.date}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default AdminDashboard;
