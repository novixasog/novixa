export default {
 async fetch(req,env){
  if(req.method!=='POST'||new URL(req.url).pathname!=='/send')return new Response(null,{status:404});
  const {NOVIXA_MAIL:binding,NOVIXA_FROM:from,NOVIXA_TO:to}=env;
  if(!binding||!from||!to)return new Response(null,{status:503});
  let data;try{data=await req.json();}catch{return new Response(null,{status:400});}
  const {subject,text}=data??{};
  if(typeof subject!=='string'||!/^\[PRUEBA\] NOVIXA: pago aprobado NX-[a-f0-9]{32}$/.test(subject)||typeof text!=='string'||text.length>800)return new Response(null,{status:400});
  try{await binding.send({from,to,subject,text});return new Response(null,{status:204});}
  catch{return new Response(null,{status:502});}
 }
};
