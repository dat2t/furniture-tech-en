/* Lớp thay thế window.claude cho bản web riêng: lưu dữ liệu bằng Firestore, đăng nhập bằng Google.
   App gọi claude.use("db") / claude.use("user") như trên claude.ai; các tính năng khác trả null
   (giọng đọc dùng giọng của máy, micro dùng nhận giọng nói của trình duyệt, không có AI coach). */
(function(){
  "use strict";
  window.__STANDALONE = true;
  const firebaseConfig = {
    apiKey: "AIzaSyC60fLrMCktmW1ABwHCa3-qHWhbnR5V6P0",
    authDomain: "furniture-tech-en.firebaseapp.com",
    projectId: "furniture-tech-en",
    storageBucket: "furniture-tech-en.firebasestorage.app",
    messagingSenderId: "1042033354963",
    appId: "1:1042033354963:web:09d8f3d97fcdb4ceda4c26"
  };
  const SKIP_KEY = "fte:skipLogin";
  let fs = null, auth = null;
  try{
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth(); fs = firebase.firestore();
    fs.enablePersistence({synchronizeTabs:true}).catch(() => {}); // dùng tiếp khi mất mạng, đồng bộ lại sau
  }catch(e){ console.warn("Firebase chưa tải được", e); }

  const clean = d => JSON.parse(JSON.stringify(d)); // Firestore không nhận giá trị undefined
  const snapDoc = s => ({exists: s.exists, data: () => s.data()});
  const MERGE = new Set(["team/config"]); // giữ trường owner khi app ghi đè ngày bắt đầu

  const db = {
    doc(path){ const r = fs.doc(path); return {
      get: () => r.get().then(snapDoc),
      set: d => MERGE.has(path) ? r.set(clean(d), {merge:true}) : r.set(clean(d)),
      delete: () => r.delete(),
      onSnapshot: cb => r.onSnapshot(s => cb(snapDoc(s)), e => console.warn(path, e))
    }; },
    collection(path){ return {
      onSnapshot: cb => fs.collection(path).onSnapshot(s => cb({docs: s.docs.map(d => ({id: d.id, exists: true, data: () => d.data()}))}), e => console.warn(path, e))
    }; }
  };

  // ---------- đăng nhập ----------
  function overlay(msg){
    const o = document.createElement("div");
    o.id = "loginOverlay";
    o.style.cssText = "position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,16,40,.72)";
    o.innerHTML = `<div style="max-width:420px;width:100%;background:var(--sheet,#fff);color:var(--ink,#1E1A3A);border-radius:14px;padding:24px;display:flex;flex-direction:column;gap:12px;font-family:inherit">
      <h2 style="margin:0;font-family:var(--f-display,inherit)">Furniture Tech EN</h2>
      <p style="margin:0">Đăng nhập bằng tài khoản Google để lưu tiến độ và hiện trong bảng nhóm.</p>
      <button id="gLogin" class="btn primary" style="justify-content:center">Đăng nhập bằng Google</button>
      <button id="gSkip" class="btn" style="justify-content:center">Học thử không đăng nhập</button>
      <p id="gMsg" style="margin:0;font-size:13px;opacity:.8">${msg || ""}</p></div>`;
    document.body.appendChild(o);
    return o;
  }
  function askLogin(msg){
    return new Promise(resolve => {
      const show = () => {
        const o = overlay(msg);
        o.querySelector("#gLogin").addEventListener("click", async () => {
          const m = o.querySelector("#gMsg"); m.textContent = "Đang mở cửa sổ đăng nhập…";
          const provider = new firebase.auth.GoogleAuthProvider(); provider.setCustomParameters({prompt:"select_account"});
          try{ const r = await auth.signInWithPopup(provider); o.remove(); resolve(r.user); }
          catch(e){
            if (e && /popup-blocked|operation-not-supported|web-storage/.test(e.code || "")){ m.textContent = "Đang chuyển sang trang đăng nhập…"; auth.signInWithRedirect(provider); }
            else if (e && e.code === "auth/unauthorized-domain") m.textContent = "Tên miền này chưa được thêm vào Firebase (Authentication → Settings → Authorized domains).";
            else if (e && e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") m.textContent = "Chưa đăng nhập được: " + (e.message || e.code);
            else m.textContent = "";
          }
        });
        o.querySelector("#gSkip").addEventListener("click", () => { try{ localStorage.setItem(SKIP_KEY, "1"); }catch{} o.remove(); resolve(null); });
      };
      if (document.body) show(); else addEventListener("DOMContentLoaded", show);
    });
  }
  const userP = !auth ? Promise.resolve(null) : new Promise(res => {
    const un = auth.onAuthStateChanged(async u => {
      un();
      if (u) return res(u);
      try{ const r = await auth.getRedirectResult(); if (r && r.user) return res(r.user); }catch{}
      let skipped = false; try{ skipped = localStorage.getItem(SKIP_KEY) === "1"; }catch{}
      res(skipped ? null : await askLogin());
    });
  });

  window.__signOut = async () => { try{ localStorage.removeItem(SKIP_KEY); }catch{} await auth.signOut(); location.reload(); };
  window.__signIn = async () => { try{ localStorage.removeItem(SKIP_KEY); }catch{} location.reload(); };

  async function userApi(u){
    window.__userEmail = u.email || "";
    // tên hiển thị cho bảng nhóm
    fs.doc(`profiles/${u.uid}`).set({name: u.displayName || (u.email || "").split("@")[0] || "Thành viên"}, {merge:true}).catch(() => {});
    // trưởng nhóm = người đầu tiên đăng nhập (ghi vào team/config.owner)
    let owner = null;
    try{
      const c = await fs.doc("team/config").get();
      owner = c.exists ? c.data().owner : null;
      if (!owner){ await fs.doc("team/config").set({owner: u.uid}, {merge:true}); owner = u.uid; }
    }catch(e){ console.warn("team/config", e); }
    return {
      id: async () => u.uid,
      isOwner: async () => owner === u.uid,
      canEdit: async () => owner === u.uid,
      profiles: async ids => {
        const out = {};
        await Promise.all(ids.map(id => fs.doc(`profiles/${id}`).get().then(s => { out[id] = {name: s.exists ? (s.data().name || "") : ""}; }).catch(() => { out[id] = {name:""}; })));
        return out;
      }
    };
  }
  let userApiP = null;
  window.claude = {
    use: async name => {
      if (name === "db" || name === "user"){
        const u = await userP; if (!u || !fs) return null;
        if (name === "db") return db;
        userApiP ||= userApi(u); return userApiP;
      }
      return null; // tts, sample (AI), dictation, permissions: không có trên bản web riêng
    }
  };
})();
