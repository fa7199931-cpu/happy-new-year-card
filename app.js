const $ = s => document.querySelector(s);
let mode = "login";
function setMode(next) {
  mode = next;
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
  $(".full-name").classList.toggle("hidden", mode !== "register");
  $('input[name="fullName"]').required = mode === "register";
  $('input[name="password"]').autocomplete = mode === "register" ? "new-password" : "current-password";
  $("#authSubmit").innerHTML = mode === "login" ? 'Open my card <span>↗</span>' : 'Create my card <span>↗</span>';
  $("#authMessage").textContent = "";
}
document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => setMode(btn.dataset.mode)));
function showCard(fullName) {
  $("#loginScreen").classList.add("hidden");
  $("#greeting").classList.remove("hidden");
  $("#recipient").textContent = fullName || "you";
  window.scrollTo({top:0,behavior:"smooth"});
}
$("#authForm").addEventListener("submit", async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const response = await fetch(`/api/${mode}`, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  const result = await response.json();
  if (response.ok) showCard(result.fullName || result.username);
  else $("#authMessage").textContent = result.error || "Something went wrong.";
});
$("#logout").addEventListener("click", async () => {
  await fetch("/api/logout",{method:"POST"});
  $("#greeting").classList.add("hidden");
  $("#loginScreen").classList.remove("hidden");
  $("#authMessage").textContent = "You have logged out.";
  window.scrollTo({top:0,behavior:"smooth"});
});
$("#celebrate").addEventListener("click", () => {
  for(let i=0;i<24;i++){
    const s=document.createElement("span");s.className="sparkle";s.textContent=["✦","✧","★","♥"][i%4];
    s.style.left=(8+Math.random()*84)+"vw";s.style.top=(20+Math.random()*65)+"vh";s.style.fontSize=(12+Math.random()*22)+"px";
    document.body.appendChild(s);setTimeout(()=>s.remove(),1500);
  }
});
$("#adminForm").addEventListener("submit", async e => {
  e.preventDefault();
  const password = new FormData(e.target).get("password");
  const r = await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
  const d = await r.json();$("#adminMessage").textContent = r.ok ? "Admin access granted." : d.error;
  if(r.ok){$("#sessionArea").classList.remove("hidden");await loadSessions();}
});
async function loadSessions(){
  const r=await fetch("/api/admin/sessions");const d=await r.json();
  if(!r.ok){$("#adminMessage").textContent=d.error;return;}
  $("#sessionList").innerHTML=d.sessions.length?d.sessions.map(s=>`<div class="session-row"><strong>${escapeHtml(s.fullName||s.username)}</strong> (@${escapeHtml(s.username)}) · Session fingerprint: <code>${escapeHtml(s.sessionFingerprint)}</code> · ${s.admin?"Admin":"Visitor"}</div>`).join(""):"<p>No active sessions found.</p>";
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("#refresh").addEventListener("click",loadSessions);
