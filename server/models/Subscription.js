const m = require('mongoose');
const s = new m.Schema({
  userId:{type:m.Types.ObjectId,ref:'User',required:true,index:true},
  planType:{type:String,enum:['Trial','Basic','Premium'],required:true},
  startDate:{type:Date,default:Date.now},
  endDate:{type:Date,default:null}
},{timestamps:true,collection:'Subscriptions'});
module.exports = m.model('Subscription', s);
