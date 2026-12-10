// Optional shared mode: fill in config.js with your Supabase project details.
// Without it, posts are saved in this browser only.
const hasCloud = Boolean(window.SUPABASE_URL && window.SUPABASE_ANON_KEY &&
  !window.SUPABASE_URL.includes("YOUR_") && !window.SUPABASE_ANON_KEY.includes("YOUR_"));
const cloud = hasCloud && window.supabase
  ? window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY)
  : null;

const KEYS = { photos: "familyPraysPhotos", lore: "familyPraysLore" };
const $ = id => document.getElementById(id);
let currentUser = null;

function localRead(key) {
  try { const data = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(data) ? data : []; }
  catch { return []; }
}
function localWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { alert("Browser storage is full. Try a smaller photo or remove an old post."); return false; }
}
function el(tag, cls, txt) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (txt !== undefined) node.textContent = txt;
  return node;
}
function dateNow() { return new Date().toLocaleDateString(); }
function switchPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.toggle("active", p.id === id));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.page === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
document.querySelectorAll(".nav-btn").forEach(b => b.addEventListener("click", () => switchPage(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); switchPage(a.dataset.go); }));
$("toTop").addEventListener("click", () => window.scrollTo({top:0,behavior:"smooth"}));

const roasts = [
  "MR. TOMATO HAS ENTERED THE CHAT. EVERYONE DUCK.",
  "CROCZ HAS REQUESTED ANOTHER FAMILY-FUNDED UPDATE.",
  "THE TALL ONE IS BLOCKING THE SUN AGAIN.",
  "THE SHARED BRAIN CELL IS ON ANNUAL LEAVE.",
  "FAMILY PEACE HAS LEFT THE SERVER.",
  "AUNTIES EVERYWHERE JUST GOT A BAD FEELING.",
  "THIS WEBSITE IS EVIDENCE. PRESERVE IT.",
  "HEIGHT IS TEMPORARY. TOMATO'S POWER IS FOREVER."
];
$("randomBtn").addEventListener("click", () => {
  $("randomResult").textContent = roasts[Math.floor(Math.random() * roasts.length)];
});
const visits = Number(localStorage.getItem("familyPraysVisits") || "0") + 1;
localStorage.setItem("familyPraysVisits", String(visits));
$("visitCount").textContent = String(visits).padStart(6, "0").slice(-6);

async function cloudUser() {
  if (!cloud) return;
  const { data } = await cloud.auth.getSession();
  currentUser = data.session?.user || null;
  updateConnectionNotice();
}
function updateConnectionNotice() {
  const notice = $("connectionNotice");
  if (!notice) return;
  const authStatus = $("authStatus");
  if (!cloud) {
    notice.querySelector("p").textContent = "LOCAL DEMO MODE: posts stay in this browser. To sync across all three devices, connect Supabase using the included setup guide.";
    if (authStatus) authStatus.textContent = "Local demo mode — connect Supabase to enable cousin accounts.";
    $("signInBtn").disabled = $("signUpBtn").disabled = $("signOutBtn").disabled = true;
    return;
  }
  $("signInBtn").disabled = $("signUpBtn").disabled = $("signOutBtn").disabled = false;
  if (authStatus) authStatus.textContent = currentUser ? `SIGNED IN: ${currentUser.email}` : "Cloud ready. Sign in or create your cousin account.";
  notice.querySelector("h2").textContent = "☁ SHARED MODE";
  notice.querySelector("p").textContent = currentUser
    ? `CONNECTED AS ${currentUser.email}. Your posts can sync with the other signed-in cousins.`
    : "Cloud is configured. Sign in with a trio account to share photos and memories. Use the sign-in panel in the setup guide.";
}

// Cloud auth helpers are exposed for the optional account panel.
async function signIn(email, password) {
  if (!cloud) return alert("Set up Supabase first. See README.");
  const { error } = await cloud.auth.signInWithPassword({ email, password });
  if (error) return alert(error.message);
  await cloudUser(); await renderAll();
}
async function signUp(email, password) {
  if (!cloud) return alert("Set up Supabase first. See README.");
  const { error } = await cloud.auth.signUp({ email, password });
  if (error) return alert(error.message);
  alert("Account created! If email confirmation is enabled, check your inbox.");
  await cloudUser();
}
async function signOut() {
  if (cloud) await cloud.auth.signOut();
  currentUser = null; await cloudUser(); await renderAll();
}
window.familyPraysAuth = { signIn, signUp, signOut };

async function fetchPosts(kind) {
  if (!cloud || !currentUser) return localRead(KEYS[kind]);
  const { data, error } = await cloud.from("trio_posts").select("*").eq("kind", kind).order("created_at", {ascending:false});
  if (error) { console.error(error); return localRead(KEYS[kind]); }
  return data || [];
}
async function addPost(kind, payload) {
  if (!cloud || !currentUser) {
    const list = localRead(KEYS[kind]);
    list.unshift({ id: crypto.randomUUID(), ...payload, date: dateNow() });
    return localWrite(KEYS[kind], list);
  }
  const { error } = await cloud.from("trio_posts").insert({
    kind, title: payload.title || payload.caption || "",
    body: payload.body || "", image_url: payload.image_url || null
  });
  if (error) { alert("Could not publish: " + error.message); return false; }
  return true;
}
async function deletePost(kind, item) {
  if (cloud && currentUser && item.id) {
    const { error } = await cloud.from("trio_posts").delete().eq("id", item.id);
    if (error) return alert(error.message);
  } else {
    localWrite(KEYS[kind], localRead(KEYS[kind]).filter(x => x.id !== item.id));
  }
  await renderAll();
}

function addDelete(parent, kind, item) {
  const btn = el("button", "delete", "DELETE ✖");
  btn.addEventListener("click", () => deletePost(kind, item));
  parent.append(btn);
}

async function renderPhotos() {
  const gallery = $("photoGallery"); gallery.replaceChildren();
  const photos = await fetchPosts("photos");
  $("emptyPhotos").hidden = photos.length > 0;
  for (const p of photos) {
    const card = el("article", "photo-card");
    const img = el("img"); img.src = p.image_url || p.image || ""; img.alt = p.title || p.caption || "Trio memory";
    const cap = el("p", "", p.title || p.caption || "ICONIC MOMENT");
    const date = el("small", "", p.created_at ? new Date(p.created_at).toLocaleDateString() : (p.date || ""));
    card.append(img, cap, date); addDelete(card, "photos", p); gallery.append(card);
  }
}
$("uploadPhoto").addEventListener("click", async () => {
  const file = $("photoFile").files[0], caption = $("photoCaption").value.trim();
  if (!file) return alert("Choose a photo first!");
  if (!file.type.startsWith("image/")) return alert("Choose an image file.");
  if (file.size > 1.5 * 1024 * 1024) return alert("Use an image smaller than 1.5 MB.");
  if (cloud && currentUser) {
    const path = `${currentUser.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
    const { error: uploadError } = await cloud.storage.from("trio-photos").upload(path, file, { upsert:false });
    if (uploadError) return alert("Photo upload failed: " + uploadError.message);
    const { data } = cloud.storage.from("trio-photos").getPublicUrl(path);
    const ok = await addPost("photos", { caption, image_url: data.publicUrl });
    if (!ok) return;
  } else {
    const reader = new FileReader();
    reader.onload = async () => {
      const ok = await addPost("photos", { caption: caption || "ICONIC MOMENT", image: reader.result });
      if (ok) { $("photoFile").value = ""; $("photoCaption").value = ""; await renderPhotos(); }
    };
    reader.readAsDataURL(file); return;
  }
  $("photoFile").value = ""; $("photoCaption").value = ""; await renderPhotos();
});

async function renderLore() {
  const list = $("loreList"); list.replaceChildren();
  const lore = await fetchPosts("lore");
  $("emptyLore").hidden = lore.length > 0;
  for (const item of lore) {
    const card = el("article", "lore-card");
    card.append(el("h3", "", "★ " + (item.title || "UNTITLED INCIDENT")), el("p", "", item.body || ""));
    card.append(el("small", "", item.created_at ? new Date(item.created_at).toLocaleDateString() : (item.date || "")));
    addDelete(card, "lore", item); list.append(card);
  }
}
$("saveLore").addEventListener("click", async () => {
  const title = $("loreTitle").value.trim(), body = $("loreBody").value.trim();
  if (!title || !body) return alert("Give the incident a title and a story!");
  if (await addPost("lore", { title, body })) {
    $("loreTitle").value = ""; $("loreBody").value = ""; await renderLore();
  }
});

async function renderAll() { await renderPhotos(); await renderLore(); }
$("audioFile").addEventListener("change", () => {
  const file = $("audioFile").files[0];
  const player = $("audioPlayer");
  if (!file) { player.removeAttribute("src"); return; }
  if (!file.type.startsWith("audio/")) return alert("Choose an audio file.");
  if (player.dataset.objectUrl) URL.revokeObjectURL(player.dataset.objectUrl);
  const url = URL.createObjectURL(file);
  player.dataset.objectUrl = url; player.src = url; player.load();
});
cloudUser().then(renderAll);
if (cloud) cloud.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null; updateConnectionNotice(); renderAll();
});

$("signInBtn").addEventListener("click", () => {
  const email = $("authEmail").value.trim(), password = $("authPassword").value;
  if (!email || !password) return alert("Enter your email and password.");
  signIn(email, password);
});
$("signUpBtn").addEventListener("click", () => {
  const email = $("authEmail").value.trim(), password = $("authPassword").value;
  if (!email || password.length < 8) return alert("Enter an email and a password with at least 8 characters.");
  signUp(email, password);
});
$("signOutBtn").addEventListener("click", signOut);
