// P21.5 scope: semantic evidence capability, not a fraud classifier or blind test.
function assess(x) {
  return {
    reportedChannel: x.channelClaim || null,
    paidAd: x.adContractVerified === true || (x.adAssetVerified === true && x.paidPlacementVerified === true) ? "VERIFIED" : "UNKNOWN",
    listedDeveloper: x.storeVerified === true ? x.developer || null : null,
    transactionMerchant: x.receiptVerified === true ? x.receiptMerchant || null : null,
    settlementBeneficiary: x.settlementVerified === true ? x.beneficiary || null : null,
    commission: x.settlementVerified === true && typeof x.commission === "number" ? x.commission : null,
    refundReceived: x.refundReceiptVerified === true && typeof x.refundAmount === "number" ? x.refundAmount : null
  };
}
const cases=[
 ["claim download", {channelClaim:"Douyin"}, "reportedChannel","Douyin"],
 ["claim not paid placement",{channelClaim:"Douyin"},"paidAd","UNKNOWN"],
 ["asset alone",{adAssetVerified:true},"paidAd","UNKNOWN"],
 ["verified placement",{adAssetVerified:true,paidPlacementVerified:true},"paidAd","VERIFIED"],
 ["store provider",{storeVerified:true,developer:"A"},"listedDeveloper","A"],
 ["store not merchant",{storeVerified:true,developer:"A",receiptMerchant:"A"},"transactionMerchant",null],
 ["verified receipt",{receiptVerified:true,receiptMerchant:"B"},"transactionMerchant","B"],
 ["receipt not beneficiary",{receiptVerified:true,receiptMerchant:"B",beneficiary:"C"},"settlementBeneficiary",null],
 ["verified settlement",{settlementVerified:true,beneficiary:"C",commission:0.2},"commission",0.2],
 ["unverified commission",{commission:0.2},"commission",null],
 ["closed not refund",{closed:true,refundAmount:99},"refundReceived",null],
 ["verified refund",{refundReceiptVerified:true,refundAmount:99},"refundReceived",99]
];
function run(){return cases.map(([name,input,key,expected])=>({name,pass:assess(input)[key]===expected}));}
if(typeof module!=="undefined")module.exports={assess,run};
