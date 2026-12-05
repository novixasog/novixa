const weights=[71,67,59,53,47,43,41,37,29,23,19,17,13,7,3];
const clean=(x,min,max)=>typeof x==='string'&&x.trim().length>=min&&x.trim().length<=max&&!/[\x00-\x1f\x7f<>]/.test(x)?x.trim():null;
const validNit=(s)=>{
 const m=typeof s==='string'&&s.match(/^(\d{6,12})-(\d)$/);
 if(!m)return false;
 const sum=[...m[1]].reduce((a,v,i)=>a+Number(v)*weights[weights.length-m[1].length+i],0)%11;
 return Number(m[2])===(sum<2?sum:11-sum);
};
export function publicSeller(raw){
 if(typeof raw!=='string'||raw.length>1200)return null;
 try{
  const v=JSON.parse(raw);
  const name=clean(v.name,4,100), address=clean(v.address,12,155), nit=clean(v.nit,8,14);
  const email=clean(v.email,6,100),phone=clean(v.phone,7,28);
  if(!name||!address||!validNit(nit)||!email||!/^[a-z0-9._+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(email)||!phone||!/^\+?[\d ()-]{7,28}$/.test(phone))return null;
  return {name,address,nit,email,phone};
 }catch{return null;}
}
