import {calculateMaterials} from './calc.js'
import {samplePartners} from '../data/partners.js'
import {getPartners} from '../services/partnerService.js'

export const stages=['Agreement Preparation','Awaiting Signature','Awaiting Payment','Enrollment','Materials Preparation','Ready for Shipment','Survey','Completed']
export function journey(p){
  const current=stages.indexOf(p.currentStage)
  return stages.map((title,id)=>({id,title,status:id===current?'current':id<current?'completed':'upcoming',date:id===current?'Current':id<current?'Complete':'Upcoming'}))
}

export function stagePatch(currentStage){
  const i=stages.indexOf(currentStage)
  return {currentStage,paymentStatus:i<2?'Not Invoiced':i===2?'Invoiced':'Paid',
    needsAttention:i<4,attentionMessage:['Prepare agreement','Awaiting signature','Payment outstanding','Enrollment pending'][i]||''}
}

export function record(p,staff=false){
  return {id:p.id,orgName:p.organization,contactName:p.primaryContact,email:p.email,phone:p.phone,
    stage:p.currentStage,estimatedStudents:p.estimatedStudents??p.studentCount,estimatedSites:p.estimatedSites??p.sites,
    sites:p.locations||[],preferredDeliveryDate:p.preferredDeliveryDate,agreementSubmittedAt:p.agreementSubmittedAt,
    signerTitle:p.signerTitle,paymentStatus:p.paymentStatus,programYear:p.programYear,shippingAddress:p.shippingAddress,
    surveyComment:p.surveyComment,surveySubmittedAt:p.surveySubmittedAt,
    notes:staff?p.notes.map(n=>({body:n.text,author:n.author,createdAt:n.createdAt})):[]}
}
export function loadRecords(){
  const current=localStorage.getItem('bh-dashboard-v2')
  if(current)return JSON.parse(current)
  const saved=getPartners()
  const samples=samplePartners.filter(p=>!saved.some(s=>s.id===p.id)).map(p=>{
    if(![2,3].includes(p.id))return p
    const locations=Array.from({length:p.sites},(_,i)=>({
      name:p.organization+' • Site '+(i+1),address:i===0?p.shippingAddress:(120+i)+' Sample Lane, Durham, NC',
      enrollment:{pk1:50,g23:50,g45:Math.floor(p.studentCount/p.sites)+(i<p.studentCount%p.sites?1:0)-100}
    }))
    return {...p,locations}
  })
  return [...saved,...samples]
}
export function enrollmentPatch(p,locations){
  return {locations,estimatedStudents:p.estimatedStudents??p.studentCount,estimatedSites:p.estimatedSites??p.sites,
    sites:locations.length,studentCount:calculateMaterials({sites:locations}).totalStudents,shippingAddress:locations[0]?.address||p.shippingAddress}
}
