// admin/auth.js
// Shared auth guard + layout. Load Supabase JS v2 before this file.

const SUPABASE_URL = "https://lbakettqsqxzhipzklpn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_2QM9ab7S-kTOCppq7EJ--Q_r09yLAsd";

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const ADMIN_NAV = [
  { href: "index.html",       label: "Dashboard" },
  { href: "products.html",    label: "Products" },
  { href: "categories.html",  label: "Categories" },
  { href: "orders.html",      label: "Orders" },
  { href: "customers.html",   label: "Customers" },
  { href: "reviews.html",     label: "Reviews" },
  { href: "pos.html",         label: "POS" },
  { href: "chat.html",        label: "Chat" },
  { href: "settings.html",    label: "Settings" },
];

async function getAdminContext() {
  const { data: { session }, error: sessionError } = await sb.auth.getSession();
  if (sessionError || !session) return null;

  const { data: profile, error: profileError } = await sb
    .from("profiles")
    .select("role, full_name")
    .eq("id", session.user.id)
    .maybeSingle();

  if (profileError) {
    console.error("Supabase RLS Error reading profile:", profileError);
    return null;
  }

  if (!profile || profile.role !== "admin") {
    console.warn("User is logged in, but profile is missing or not admin:", profile);
    return null;
  }

  return { session, profile };
}

async function guardAdminPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    const path = window.location.pathname;
    if (!path.endsWith("/admin/index.html") && !path.endsWith("/admin/")) {
      window.location.replace("index.html");
    }
    return null;
  }
  return ctx;
}

async function logout() {
  await sb.auth.signOut();
  window.location.replace("index.html");
}

function renderAdminLayout({ profile, activePage }) {
  if (document.getElementById("adminMain")) return document.getElementById("adminMain");

  // Inject CSS dynamically
  if (!document.getElementById("adminLayoutStyles")) {
    const style = document.createElement("style");
    style.id = "adminLayoutStyles";
    style.innerHTML = `
      .admin-topbar { height: 56px; background: #111827; color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 20px; position: sticky; top: 0; z-index: 100; }
      .admin-topbar .brand { font-weight: 600; }
      .admin-topbar .right { display: flex; align-items: center; gap: 12px; }
      .admin-topbar .who { font-size: 14px; opacity: .85; }
      .btn-logout { background: #ef4444; color: #fff; border: 0; padding: 8px 12px; border-radius: 6px; cursor: pointer; }
      
      /* Mobile Menu Button (Hidden on Desktop) */
      .mobile-menu-btn { display: none; background: none; border: 0; color: white; font-size: 24px; cursor: pointer; padding: 0 10px; }
      
      .admin-sidebar { position: fixed; top: 56px; left: 0; bottom: 0; width: 200px; background: #fff; border-right: 1px solid #e5e7eb; padding: 16px 10px; z-index: 99; overflow-y: auto; }
      .admin-sidebar nav { display: flex; flex-direction: column; gap: 4px; }
      .nav-link { padding: 10px 12px; border-radius: 6px; color: #333; text-decoration: none; font-size: 14px; }
      .nav-link:hover { background: #f1f2f4; }
      .nav-link.active { background: #e8f0fe; color: #1f6feb; font-weight: 600; }
      
      .admin-main { margin-left: 200px; padding: 24px; min-height: calc(100vh - 56px); }

      /* Mobile Responsive Layout */
      @media (max-width: 768px) {
        .mobile-menu-btn { display: block; }
        .admin-topbar .who { display: none; }
        
        .admin-sidebar { 
          display: none; /* Hide by default on mobile */
          position: fixed;
          top: 56px;
          left: 0;
          right: 0;
          bottom: auto;
          width: 100%;
          border-right: none;
          border-bottom: 1px solid #e5e7eb;
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
        }
        
        .admin-sidebar.show {
          display: block;
        }

        .admin-sidebar nav { 
          display: grid; 
          grid-template-columns: repeat(2, 1fr); /* 2 columns for better touch targets */
          gap: 8px; 
          padding: 10px;
        }
        .nav-link { 
          text-align: center; 
          font-size: 14px; 
          padding: 12px 4px; 
          background: #f4f5f7;
          border: 1px solid #e5e7eb;
        }
        .nav-link.active {
          border-color: #1f6feb;
        }
        .admin-main { 
          margin-left: 0; 
          padding: 16px; 
        }
      }
    `;
    document.head.appendChild(style);
  }

  const topbar = document.createElement("header");
  topbar.className = "admin-topbar";
  topbar.innerHTML = `
    <div style="display: flex; align-items: center; gap: 10px;">
      <button class="mobile-menu-btn" id="mobileMenuBtn">&#8942;</button>
      <div class="brand">Admin Panel</div>
    </div>
    <div class="right">
      <span class="who">${profile.full_name || "Admin"}</span>
      <button id="logoutBtn" class="btn-logout">Logout</button>
    </div>`;

  const sidebar = document.createElement("aside");
  sidebar.className = "admin-sidebar";
  sidebar.id = "adminSidebar";
  sidebar.innerHTML = `<nav>${ADMIN_NAV.map(i => `
    <a href="${i.href}" class="nav-link ${i.href === activePage ? "active" : ""}">${i.label}</a>
  `).join("")}</nav>`;

  const main = document.createElement("main");
  main.className = "admin-main";
  main.id = "adminMain";

  document.body.appendChild(topbar);
  document.body.appendChild(sidebar);
  document.body.appendChild(main);

  document.getElementById("logoutBtn").addEventListener("click", logout);
  
  // Toggle mobile menu
  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("adminSidebar").classList.toggle("show");
  });

  return main;
}