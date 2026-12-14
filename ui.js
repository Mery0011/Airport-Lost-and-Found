const el=id=>document.getElementById(id);
const shared=location.protocol==="http:" || location.protocol==="https:";
if(shared){
  el("staff-auth").hidden=false;
  el("staff-key").required=true;
  el("storage-mode").textContent="Staff records use the shared inventory.";
}
let searchVersion=0;
const storageKey="airport-found-items-v1";
function saved(){
  try{return JSON.parse(localStorage.getItem(storageKey)||"[]");}catch{return [];}
}
function line(parent,tag,value){
  const child=document.createElement(tag);
  child.textContent=value;
  parent.append(child);
  return child;
}
for(const name of Object.keys(aliases))el("item").add(new Option(name,name));
el("entry").onsubmit=async e=>{
  e.preventDefault();
  const item=el("item").value, place=el("place").value.trim(),note=el("note").value.trim();
  if(!place||!note){el("status").textContent="Enter a location and description.";return;}
  const button=e.submitter || el("entry").querySelector("button");
  if(button.disabled)return;
  button.disabled=true;
  let record={id:"LF-"+Date.now(),item,place,note};
  try{
    if(shared){
      const response=await fetch("/api/found-items",{
        method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+el("staff-key").value},
        body:JSON.stringify({item,place,note})
      });
      if(!response.ok){
        el("status").textContent=response.status===401?"Enter the correct staff access key.":"Shared inventory unavailable. Check the record before retrying.";
        return;
      }
      record=await response.json();
    }else{
      localStorage.setItem(storageKey,JSON.stringify([...saved(),record]));
    }
    el("entry").reset();
    el("entry").hidden=true;
    el("saved-actions").hidden=false;
    el("status").textContent="Saved "+record.id+". This item is now searchable.";
    el("new-report").focus();
  }catch{el("status").textContent="Could not confirm that the record was saved."; }
  finally{button.disabled=false;}
};
function showReportForm(){
  el("saved-actions").hidden=true;
  el("status").textContent="";
  el("entry").hidden=false;
}
el("new-report").onclick=()=>{
  showReportForm();
  el("item").focus();
};
function openPassengerReport(){
  el("passenger-report").reset();
  el("passenger-report").hidden=false;
  el("report-status").textContent="";
  el("home-view").hidden=true;
  el("report-view").hidden=false;
  el("lost-description").focus();
}
const reportLink=line(el("search"),"button","Report a lost item");
reportLink.type="button";
reportLink.onclick=openPassengerReport;
el("passenger-report").onsubmit=async e=>{
  e.preventDefault();
  const status=el("report-status");
  const submit=el("submit-report");
  if(submit.disabled)return;
  if(!shared){
    status.textContent="Open the Lost & Found website to submit your report online.";
    return;
  }
  submit.disabled=true;
  el("report-home").disabled=true;
  status.textContent="Submitting your report…";
  try{
    const response=await fetch("/api/lost-reports",{
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        description:el("lost-description").value.trim(),
        lastSeen:el("last-seen").value.trim(),
        phone:el("report-phone").value.trim(),
        email:el("report-email").value.trim()
      })
    });
    const data=await response.json();
    if(response.status!==201 || !data.reference){
      status.textContent=data.error || "We could not confirm your submission. Please contact the desk.";
      return;
    }
    el("passenger-report").reset();
    el("passenger-report").hidden=true;
    status.textContent="Your report has been submitted. We’ll contact you if your item is found. Reference: "+data.reference;
  }catch{
    status.textContent="We could not confirm your submission. Please contact the desk.";
  }finally{
    submit.disabled=false;
    el("report-home").disabled=false;
    if(el("passenger-report").hidden)el("report-home").focus();
  }
};
function returnHome(){
  searchVersion++;
  reportLink.hidden=false;
  el("report-view").hidden=true;
  el("home-view").hidden=false;
  showReportForm();
  el("staff").open=false;
  el("search").reset();
  el("results").replaceChildren();
  el("query").focus();
  window.scrollTo(0,0);
}
el("home").onclick=returnHome;
el("report-home").onclick=returnHome;
el("search").onsubmit=async e=>{
  e.preventDefault();
  const query=el("query").value.trim();
  reportLink.hidden=true;
  const version=++searchVersion;
  const panel=el("results");
  let inventory=saved();
  if(shared){
    const params=new URLSearchParams({q:query});
    for(const [item,alias] of Object.entries(aliases)){
      if(alias.test(query))params.append("item",item);
    }
    panel.textContent="Searching shared inventory…";
    try{
      const response=await fetch("/api/found-items?"+params);
      if(!response.ok)throw Error();
      const data=await response.json();
      if(version!==searchVersion)return;
      inventory=[...data.records,...inventory];
    }catch{
      if(version===searchVersion)panel.textContent="Shared inventory unavailable. Please try again.";
      return;
    }
  }
  const hits=retrieve(query,[...inventory,...samples]);
  panel.replaceChildren();
  line(panel,"h2",hits.length?"Possible matches":"No matching record");
  if(!hits.length){
    const message=line(panel,"p","We haven’t found an item matching your description yet. You can ");
    const link=line(message,"a","fill out a lost item report online");
    link.href="#report-view";
    link.onclick=event=>{
      event.preventDefault();
      openPassengerReport();
    };
    message.append(" or visit the Terminal 1 Lost & Found desk to file one in person.");
  }
  for(const {record,summary} of hits){
    const card=document.createElement("article"); panel.append(card);
    line(card,"small",record.id+" · Found at "+record.place);
    line(card,"h3",record.item);
    line(card,"p",record.note);
    line(card,"small",summary);
    line(card,"p","To claim this item, visit the Terminal 1 Lost & Found desk and give reference "+record.id+".");
  }
  const explainMatch=hits.length && location.protocol.startsWith("http");
  const explanation=explainMatch ? line(panel,"p","") : null;
  const actions=document.createElement("div");
  panel.append(actions);
  const home=line(actions,"button","Home");
  home.type="button";
  home.onclick=returnHome;
  if(explanation){
    try{
      const res=await fetch("/explain",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,records:hits.map(h=>h.record)})});
      if(res.ok){const data=await res.json();if(data.answer)explanation.textContent="Match explanation: "+data.answer;}
    }catch{/* Retrieved records remain available. */}
  }
};
