// Isolated outbound service. No traffic leaves workerd.
export default {async fetch(req) {
  const {hostname,pathname}=new URL(req.url);
  if(pathname.endsWith("/token") && req.method==="POST"){
    const form=await req.formData();
    if(form.get("code")==="test" && form.get("client_secret")==="fake")
      return Response.json({access_token:"mock"});
  }
  if(req.headers.get("Authorization")==="Bearer mock"){
    if(hostname==="openidconnect.googleapis.com") return Response.json({sub:"google-test"});
    if(hostname==="kapi.kakao.com") return Response.json({id:123});
  }
  return new Response(null,{status:400});
}};
