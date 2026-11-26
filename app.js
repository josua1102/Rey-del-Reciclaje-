const STORE = "reyReciclajeV2";
let authMode = "login";
let currentUser = null;
let gameState = null;

const $ = (id) => document.getElementById(id);
const readDB = () => {
  try { return JSON.parse(localStorage.getItem(STORE)) || {users: []}; }
  catch { return {users: []}; }
};
const saveDB = (db) => localStorage.setItem(STORE, JSON.stringify(db));
const getUser = () => {
  const db = readDB();
  return db.users.find(u => u.id === currentUser) || null;
};
const updateUser = (fn) => {
  const db = readDB();
  const user = db.users.find(u => u.id === currentUser);
  if (!user) return;
  fn(user); saveDB(db); renderStats();
};
const safeText = (value) => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function setAuthMode(mode) {
  authMode = mode;
  document.querySelectorAll("[data-auth]").forEach(b => b.classList.toggle("active", b.dataset.auth === mode));
  $("authSubmit").innerHTML = mode === "login" ? 'Entrar a la aventura <span>→</span>' : 'Crear mi cuenta <span>→</span>';
  $("emailLabel").classList.toggle("hidden", mode === "login");
  $("email").required = mode === "register";
  $("authMessage").textContent = "";
}
document.querySelectorAll("[data-auth]").forEach(b => b.addEventListener("click", () => setAuthMode(b.dataset.auth)));

$("authForm").addEventListener("submit", e => {
  e.preventDefault();
  const name = $("username").value.trim();
  const email = $("email").value.trim().toLowerCase();
  const password = $("password").value;
  const db = readDB();
  if (authMode === "register") {
    if (!name || !email || password.length < 4) return;
    if (db.users.some(u => u.email === email)) { $("authMessage").textContent = "Ese correo ya tiene una cuenta en este dispositivo."; return; }
    const user = {id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), name, email, password, points:0, xp:0, games:0, history:[], achievements:[]};
    db.users.push(user); saveDB(db); currentUser = user.id; enterGame();
  } else {
    const user = db.users.find(u => u.name.toLowerCase() === name.toLowerCase() && u.password === password);
    if (!user) { $("authMessage").textContent = "No encontramos esa cuenta. Revisá los datos o creá una cuenta nueva."; return; }
    currentUser = user.id; enterGame();
  }
});

function enterGame() {
  $("authView").classList.add("hidden"); $("gameView").classList.remove("hidden");
  showPage("home"); renderAll();
}
function showPage(page) {
  closeGame();
  document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
  const target = $(page + "Page"); if (target) target.classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === page));
  if (page === "ranking") renderRanking();
  if (page === "profile") renderProfile();
  if (page === "achievements") renderAchievements();
  if (page === "admin") renderAdmin();
}
document.querySelectorAll("[data-view]").forEach(b => b.addEventListener("click", e => {e.preventDefault(); if (!currentUser) return; showPage(b.dataset.view);}));
document.querySelectorAll("[data-game]").forEach(b => b.addEventListener("click", () => startGame(b.dataset.game)));
$("logoutBtn").addEventListener("click", () => { currentUser = null; $("gameView").classList.add("hidden"); $("authView").classList.remove("hidden"); $("authForm").reset(); });
$("closeGame").addEventListener("click", closeGame);

function levelFor(xp) { return Math.floor(xp / 100) + 1; }
function renderStats() {
  const u = getUser(); if (!u) return;
  const level = levelFor(u.xp);
  $("topPoints").textContent = u.points; $("topLevel").textContent = level;
  $("points").textContent = u.points; $("levelNumber").textContent = level;
  $("levelName").textContent = level >= 5 ? "Maestro del planeta" : level >= 3 ? "Protector ecológico" : level >= 2 ? "Explorador verde" : "Aprendiz verde";
  $("xpBar").style.width = (u.xp % 100) + "%";
  $("xpText").textContent = `${u.xp % 100} / 100 XP para el próximo nivel`;
  $("welcomeName").textContent = u.name;
}
function renderAll(){renderStats();renderProfile();renderRanking();renderAchievements();renderAdmin();}
function renderProfile() {
  const u=getUser(); if(!u)return;
  $("profileName").textContent=u.name; $("profileEmail").textContent=u.email;
  $("profilePoints").textContent=u.points; $("profileLevel").textContent=levelFor(u.xp); $("gamesPlayed").textContent=u.games;
  $("historyList").innerHTML = u.history.length ? u.history.slice(0,8).map(h=>`<div class="history-item">${safeText(h)}</div>`).join("") : '<p>Todavía no completaste desafíos. ¡Tu aventura empieza ahora!</p>';
}
function renderRanking() {
  const db=readDB(); const users=[...db.users].sort((a,b)=>b.points-a.points);
  $("rankingList").innerHTML = users.length ? users.map((u,i)=>`<div class="rank-row"><span class="rank-number">${i+1}</span><span class="rank-name">${i===0?"👑 ":""}${safeText(u.name)} ${u.id===currentUser?"(vos)":""}</span><span class="rank-points">${u.points} pts</span></div>`).join("") : "Todavía no hay jugadores.";
}
const badges=[["first","🌱","Primer paso","Completá tu primer minijuego."],["sort","♻️","Separador experto","Completá el desafío de reciclaje."],["quiz","🧠","Ecoexperto","Respondé el Ecoquiz."],["clean","🧤","Parque limpio","Completá Limpia el planeta."],["memory","🃏","Buena memoria","Completá Memoria ecológica."],["hundred","⭐","Centenario","Alcanzá 100 puntos."]];
function renderAchievements(){
  const u=getUser(); if(!u)return;
  $("achievementGrid").innerHTML=badges.map(([id,icon,title,desc])=>{const earned=u.achievements.includes(id);return `<div class="achievement ${earned?"unlocked":""}"><div class="medal">${icon}</div><b>${title}</b><small>${earned?"¡Desbloqueado!":desc}</small></div>`}).join("");
}
function renderAdmin(){
  const db=readDB(); $("adminUsers").textContent=db.users.length;
  $("adminGames").textContent=db.users.reduce((n,u)=>n+u.games,0);
  $("adminPoints").textContent=db.users.reduce((n,u)=>n+u.points,0);
}
$("resetBtn").addEventListener("click",()=>{
  if(confirm("¿Seguro que querés borrar todas las cuentas y el progreso de prueba de este navegador?")){
    localStorage.removeItem(STORE); currentUser=null; $("gameView").classList.add("hidden"); $("authView").classList.remove("hidden"); $("authForm").reset();
  }
});
function award(game,points,xp=points) {
  updateUser(u=>{
    u.points+=points; u.xp+=xp; u.games++;
    u.history.unshift(`${game}: +${points} puntos · ${new Date().toLocaleDateString("es-AR")}`);
    if(!u.achievements.includes("first"))u.achievements.push("first");
    const key={sort:"sort",quiz:"quiz",clean:"clean",memory:"memory"}[gameState?.type];
    if(key&&!u.achievements.includes(key))u.achievements.push(key);
    if(u.points>=100&&!u.achievements.includes("hundred"))u.achievements.push("hundred");
  });
}
function startGame(type) {
  gameState={type}; $("gamePanel").classList.remove("hidden"); $("gamePanel").scrollIntoView({behavior:"smooth",block:"start"});
  const titles={sort:"Reciclaje correcto",quiz:"Ecoquiz",clean:"Limpia el planeta",memory:"Memoria ecológica"};
  $("gameTitle").textContent=titles[type];
  ({sort:renderSort,quiz:renderQuiz,clean:renderClean,memory:renderMemory}[type])();
}
function closeGame(){ $("gamePanel").classList.add("hidden"); gameState=null; }
function result(title,points,detail){
  $("gameContent").innerHTML=`<div class="game-result"><div class="big">🎉</div><h3>${title}</h3><p>${detail}</p><b>+${points} puntos · +${points} XP</b><br><br><button class="primary" id="againBtn">Volver a jugar</button> <button class="secondary" id="backBtn">Volver al inicio</button></div>`;
  award(title,points); $("againBtn").onclick=()=>startGame(gameState?.type||"sort"); $("backBtn").onclick=()=>{closeGame();showPage("home");};
}
const bins=[["Azul","📘"],["Amarillo","🟡"],["Verde","🟢"],["Marrón","🟤"]];
const waste=[["📰","Diario","Azul"],["🥫","Lata","Amarillo"],["🍾","Botella de vidrio","Verde"],["🍌","Cáscara de banana","Marrón"],["📦","Caja de cartón","Azul"],["🥤","Botella plástica","Amarillo"],["🫙","Frasco de vidrio","Verde"],["🍂","Hojas secas","Marrón"]];
function renderSort(){
  gameState={type:"sort",items:[...waste].sort(()=>Math.random()-.5),index:0,score:0};
  drawSort();
}
function drawSort(){
  const s=gameState;if(s.index>=s.items.length){result("¡Misión cumplida!",s.score*10,`Clasificaste correctamente ${s.score} de ${s.items.length} residuos.`);return;}
  const item=s.items[s.index];
  $("gameContent").innerHTML=`<p class="game-instruction">Elegí el contenedor correcto para este residuo. Aciertos: ${s.score}/${s.items.length}</p><div class="item-display">${item[0]}<div style="font:800 18px Outfit">${item[1]}</div></div><div class="game-options">${bins.map(([n,ic])=>`<button class="choice" data-bin="${n}">${ic} ${n}</button>`).join("")}</div><div class="game-feedback" id="feedback"></div>`;
  document.querySelectorAll("[data-bin]").forEach(b=>b.onclick=()=>{
    if(b.dataset.bin===item[2]){s.score++;$("feedback").textContent="¡Correcto! +1 acierto 🌟";$("feedback").style.color="#258653";}
    else{$("feedback").textContent=`Casi. La respuesta correcta era ${item[2]}.`; $("feedback").style.color="#b44737";}
    document.querySelectorAll("[data-bin]").forEach(x=>x.disabled=true);
    setTimeout(()=>{s.index++;drawSort();},850);
  });
}
const questions=[
 ["¿Cuál de estos residuos puede reciclarse como papel?","Diario","Cáscara de banana","Servilleta sucia",0],
 ["¿Qué acción ayuda a ahorrar agua?","Dejar la canilla abierta","Cerrar la canilla al cepillarse","Lavar la vereda con manguera",1],
 ["¿Qué significa reutilizar?","Volver a usar un objeto","Tirar todo junto","Comprar más envases",0],
 ["¿Qué residuo suele ir al contenedor de vidrio?","Botella de vidrio","Restos de comida","Papel de diario",0],
 ["¿Por qué es importante separar residuos?","Para generar más basura","Para facilitar su recuperación","Para ensuciar menos los cestos",1]
];
function renderQuiz(){
 gameState={type:"quiz",index:0,score:0,qs:[...questions].sort(()=>Math.random()-.5)};drawQuiz();
}
function drawQuiz(){
 const s=gameState;if(s.index>=s.qs.length){result("¡Ecoexperto!",s.score*15,`Respondiste bien ${s.score} de ${s.qs.length} preguntas.`);return;}
 const q=s.qs[s.index];$("gameContent").innerHTML=`<p class="game-instruction">Pregunta ${s.index+1} de ${s.qs.length} · Aciertos: ${s.score}</p><div class="quiz-question">${q[0]}</div>${q.slice(1,4).map((a,i)=>`<button class="choice quiz-choice" data-answer="${i}">${a}</button>`).join("")}<div class="game-feedback" id="feedback"></div>`;
 document.querySelectorAll("[data-answer]").forEach(b=>b.onclick=()=>{const ok=Number(b.dataset.answer)===q[4];if(ok)s.score++;$("feedback").textContent=ok?"¡Muy bien! 🌿":"¡A seguir aprendiendo!";$("feedback").style.color=ok?"#258653":"#b44737";document.querySelectorAll("[data-answer]").forEach(x=>x.disabled=true);setTimeout(()=>{s.index++;drawQuiz();},800);});
}
function renderClean(){
 const icons=["🥤","📰","🥫","🍾","🍌","📦","🍂","🧴"];gameState={type:"clean",left:[...icons].sort(()=>Math.random()-.5),found:0};
 $("gameContent").innerHTML=`<p class="game-instruction">Tocá cada residuo para recogerlo y limpiar el parque. ¡Encontrá todos!</p><div class="clean-items">${gameState.left.map((x,i)=>`<button class="trash-item" data-trash="${i}">${x}</button>`).join("")}</div><div class="game-feedback" id="feedback">Residuos recogidos: 0/${icons.length}</div>`;
 document.querySelectorAll("[data-trash]").forEach(b=>b.onclick=()=>{if(b.classList.contains("done"))return;b.classList.add("done");gameState.found++;$("feedback").textContent=`Residuos recogidos: ${gameState.found}/8`;if(gameState.found===8)setTimeout(()=>result("¡Parque recuperado!",80,"¡Gracias por ayudar a limpiar este lugar!"),450);});
}
function renderMemory(){
 const symbols=["🌳","💧","♻️","🐢"];const cards=[...symbols,...symbols].sort(()=>Math.random()-.5);
 gameState={type:"memory",cards,opened:[],matched:[],moves:0};
 $("gameContent").innerHTML=`<p class="game-instruction">Encontrá las cuatro parejas. Tocá dos cartas por turno.</p><div class="memory-board">${cards.map((x,i)=>`<button class="memory-card" data-card="${i}">❔</button>`).join("")}</div><div class="game-feedback" id="feedback">Parejas: 0/4 · Movimientos: 0</div>`;
 document.querySelectorAll("[data-card]").forEach(b=>b.onclick=()=>flipCard(Number(b.dataset.card)));
}
function flipCard(i){
 const s=gameState;if(s.opened.length===2||s.opened.includes(i)||s.matched.includes(i))return;
 s.opened.push(i);const btn=document.querySelector(`[data-card="${i}"]`);btn.textContent=s.cards[i];btn.classList.add("flipped");
 if(s.opened.length===2){s.moves++;const [a,b]=s.opened;
  if(s.cards[a]===s.cards[b]){s.matched.push(a,b);document.querySelectorAll(`[data-card="${a}"],[data-card="${b}"]`).forEach(x=>x.classList.add("matched"));s.opened=[];}
  $("feedback").textContent=`Parejas: ${s.matched.length/2}/4 · Movimientos: ${s.moves}`;
  if(s.matched.length===8){setTimeout(()=>result("¡Memoria increíble!",Math.max(30,100-s.moves*5),`Encontraste todas las parejas en ${s.moves} movimientos.`),500);return;}
  if(s.opened.length===2)setTimeout(()=>{s.opened.forEach(n=>{const x=document.querySelector(`[data-card="${n}"]`);if(x&&!x.classList.contains("matched")){x.textContent="❔";x.classList.remove("flipped");}});s.opened=[];},750);
 }
}
