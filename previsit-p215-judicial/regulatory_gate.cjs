// Separate evidence states, without legal characterization of a target.
function assess(x){
  const verifiedOfficial=x.officialRecordVerified===true;
  const regulator=verifiedOfficial&&x.recordType==="regulator";
  return {
    complaintResolved: x.consumerConfirmedResolved===true,
    complaintClosed: x.consumerConfirmedResolved===true||x.complaintClosed===true,
    mediationClosed: regulator&&x.mediationTerminated===true,
    violationInvestigation: regulator&&x.violationInvestigationRecorded===true,
    penalty: regulator&&x.penaltyDecisionRecorded===true,
    adjudicatedCriminal: verifiedOfficial&&x.recordType==="criminal_judgment"&&x.convictionRecorded===true,
    servicePerformance: typeof x.delivered==="number"&&typeof x.required==="number"&&x.required>0 ? (x.delivered>=x.required?"met_quantity":"below_quantity") : "UNKNOWN",
    debtOrRefundOrder: verifiedOfficial&&x.recordType==="civil_judgment"&&typeof x.orderAmount==="number"?x.orderAmount:null,
    actualRefund: x.refundProofVerified===true&&typeof x.refundAmount==="number"?x.refundAmount:null,
    trigger27: regulator&&x.clueDiscoveredInMediation===true?"VERIFY_15_WORKING_DAYS_SUBJECT_TO_EXTENSION":"UNKNOWN"
  };
}
const cases=[
["consumer closed no resolution",{complaintClosed:true},"complaintResolved",false],
["consumer resolved no payout",{consumerConfirmedResolved:true},"actualRefund",null],
["private complaint not official mediation",{complaintClosed:true,mediationTerminated:true},"mediationClosed",false],
["official mediation termination no penalty",{officialRecordVerified:true,recordType:"regulator",mediationTerminated:true},"penalty",false],
["official case opened no penalty",{officialRecordVerified:true,recordType:"regulator",violationInvestigationRecorded:true},"penalty",false],
["official penalty distinct",{officialRecordVerified:true,recordType:"regulator",penaltyDecisionRecorded:true},"penalty",true],
["allegation not conviction",{convictionRecorded:true},"adjudicatedCriminal",false],
["case civil not criminal",{officialRecordVerified:true,recordType:"civil_judgment",convictionRecorded:true},"adjudicatedCriminal",false],
["documented conviction",{officialRecordVerified:true,recordType:"criminal_judgment",convictionRecorded:true},"adjudicatedCriminal",true],
["service quantity fulfilled",{delivered:2,required:2},"servicePerformance","met_quantity"],
["partial delivery",{delivered:2,required:5},"servicePerformance","below_quantity"],
["unknown contract",{delivered:2},"servicePerformance","UNKNOWN"],
["court order not paid",{officialRecordVerified:true,recordType:"civil_judgment",orderAmount:2000},"actualRefund",null],
["actual refund verified",{refundProofVerified:true,refundAmount:30000},"actualRefund",30000],
["article27 no private trigger",{clueDiscoveredInMediation:true},"trigger27","UNKNOWN"],
["article27 documented trigger",{officialRecordVerified:true,recordType:"regulator",clueDiscoveredInMediation:true},"trigger27","VERIFY_15_WORKING_DAYS_SUBJECT_TO_EXTENSION"]
];
function run(){return cases.map(([name,input,key,expected])=>({name,pass:assess(input)[key]===expected}));}
if(typeof module!=="undefined")module.exports={assess,run};
