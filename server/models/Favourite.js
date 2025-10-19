const m = require('mongoose');
const s = new m.Schema({
  userId:{type:m.Types.ObjectId,ref:'User',required:true,index:true},
  beachId:{type:m.Types.ObjectId,ref:'Beach',required:true}
},{timestamps:true,collection:'Favourites'});
s.index({userId:1,beachId:1},{unique:true});
module.exports = m.model('Favourite', s);
