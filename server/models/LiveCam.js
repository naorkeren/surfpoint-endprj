const m = require('mongoose');
const s = new m.Schema({
  beachId:{type:m.Types.ObjectId,ref:'Beach',required:true,index:true},
  url:{type:String,required:true},
  provider:{type:String,enum:['youtube','vimeo','custom','other'],default:'custom'},
  active:{type:Boolean,default:true},
  title:{type:String,trim:true},
  description:{type:String,trim:true}
},{timestamps:true,collection:'LiveCams'});

// אינדקס ייחודי - חוף אחד יכול להיות לו מצלמה פעילה אחת
s.index({beachId:1,active:1},{unique:true,partialFilterExpression:{active:true}});

module.exports = m.model('LiveCam', s);
