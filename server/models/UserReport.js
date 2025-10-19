const m = require('mongoose');
const s = new m.Schema({
  userId:{type:m.Types.ObjectId,ref:'User',required:true,index:true},
  beachId:{type:m.Types.ObjectId,ref:'Beach',required:true,index:true},
  reportText:{type:String,required:true},
  mediaUrl:{type:String},
  reportType:{type:String,default:'General'},
  reportDate:{type:Date,default:Date.now}
},{timestamps:true,collection:'UserReports'});
s.index({beachId:1,reportDate:1});
module.exports = m.model('UserReport', s);
