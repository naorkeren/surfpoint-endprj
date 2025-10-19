const m = require('mongoose');
const s = new m.Schema({
  beachId:{type:m.Types.ObjectId,ref:'Beach',required:true,index:true},
  mapURL:{type:String,required:true}
},{timestamps:true,collection:'Maps'});
module.exports = m.model('Map', s);
