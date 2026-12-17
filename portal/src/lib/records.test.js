import test from 'node:test'
import assert from 'node:assert/strict'
import {record,journey,enrollmentPatch,stagePatch,stages} from './records.js'
import {createPartner} from '../services/partnerService.js'

const p=createPartner({organizationName:'Example', signerFirstName:'A', signerLastName:'B',
  preferredDeliveryDate:'2027-04-15',totalStudents:'100',numberOfSites:'2'})
test('agreement maps to one organization and begins the staff workflow',()=>{
  assert.equal(p.primaryContact,'A B')
  assert.equal(record(p).estimatedStudents,100)
  assert.equal(p.programYear,'2027')
  assert.equal(journey(p).find(s=>s.status==='current').id,0)
})
test('every stage has a single current step and consistent payment status',()=>{
  for(const stage of stages){
    const patch=stagePatch(stage)
    assert.deepEqual(journey(patch).filter(s=>s.status==='current').map(s=>s.title),[stage])
  }
  assert.equal(stagePatch('Awaiting Payment').paymentStatus,'Invoiced')
  assert.equal(stagePatch('Enrollment').paymentStatus,'Paid')
})
test('site totals preserve the original agreement and staff notes stay private',()=>{
  const next={...p,...enrollmentPatch(p,[{name:'School',address:'1 Main',enrollment:{pk1:10,g23:20,g45:15}}]),
    notes:[{text:'Private'}]}
  assert.equal(next.studentCount,45)
  assert.equal(record(next).estimatedStudents,100)
  assert.equal(record(next).estimatedSites,2)
  assert.equal(record(next).notes.length,0)
  assert.equal(record(next,true).notes[0].body,'Private')
})
