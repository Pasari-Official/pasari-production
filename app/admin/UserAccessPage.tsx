"use client";
import { useState } from "react";
import { hasDuplicateEmail, hasDuplicateRoleName, isLastActiveSuperAdmin, isValidWorkEmail, nextUserId, normalizeEmail } from "@/lib/user-management";
import { Mail, UserPlus, ArrowRight, Check, Download, Plus, ShieldCheck } from "lucide-react";
import { Title } from "./ui";
import { SelectDropdown } from "@/components/SelectDropdown";
const accessModules = [
  { key: "dashboard", name: "Dashboard & Analytics", actions: ["Lihat", "Ekspor"] },
  { key: "orders", name: "Pesanan & Checkout", actions: ["Lihat", "Buat", "Ubah", "Konfirmasi", "Batalkan"] },
  { key: "products", name: "Produk & Katalog", actions: ["Lihat", "Buat", "Ubah", "Hapus", "Publikasikan"] },
  { key: "pricing", name: "Pricing Center", actions: ["Lihat", "Buat aturan", "Ubah harga", "Setujui harga", "Ekspor"] },
  { key: "customers", name: "Pelanggan & B2B", actions: ["Lihat", "Buat", "Ubah", "Verifikasi", "Nonaktifkan"] },
  { key: "inventory", name: "Inventory & Supply", actions: ["Lihat", "Mutasi stok", "Stock opname", "Kelola PO", "Kelola supplier"] },
  { key: "delivery", name: "Delivery Management", actions: ["Lihat", "Atur pengiriman", "Ubah status"] },
  { key: "finance", name: "Finance & Receivables", actions: ["Lihat", "Catat pembayaran", "Kelola piutang", "Terbitkan invoice", "Rekonsiliasi"] },
  { key: "documents", name: "Document Center", actions: ["Lihat", "Buat dokumen", "Unduh PDF", "Ekspor data"] },
  { key: "reports", name: "Reports", actions: ["Lihat", "Ekspor", "Jadwalkan"] },
  { key: "users", name: "Users & Permissions", actions: ["Lihat pengguna", "Kelola pengguna", "Buat role", "Atur izin", "Kelola sesi"] },
  { key: "system", name: "Settings & Audit Logs", actions: ["Lihat", "Ubah pengaturan", "Lihat audit log", "Kelola approval"] },
];
const initialAccessRoles = [
  { id: "super_admin", name: "Super Admin", description: "Akses penuh seluruh modul dan konfigurasi", system: true, members: 1, permissions: accessModules.flatMap(m => m.actions.map(a => `${m.key}:${a}`)) },
  { id: "sales_manager", name: "Sales Manager", description: "Mengelola tim sales, pelanggan, pesanan, dan pengiriman", system: true, members: 3, permissions: ["dashboard:Lihat","dashboard:Ekspor","orders:Lihat","orders:Buat","orders:Ubah","orders:Konfirmasi","products:Lihat","customers:Lihat","customers:Buat","customers:Ubah","inventory:Lihat","delivery:Lihat","delivery:Atur pengiriman","delivery:Ubah status","documents:Lihat","documents:Buat dokumen","documents:Unduh PDF","reports:Lihat"] },
  { id: "pricing_manager", name: "Pricing Manager", description: "Menyiapkan price book dan aturan harga", system: true, members: 2, permissions: ["dashboard:Lihat","products:Lihat","pricing:Lihat","pricing:Buat aturan","pricing:Ubah harga","customers:Lihat","documents:Lihat","reports:Lihat"] },
  { id: "finance_manager", name: "Finance Manager", description: "Pembayaran, piutang, invoice, dan rekonsiliasi", system: true, members: 2, permissions: ["dashboard:Lihat","orders:Lihat","pricing:Lihat","pricing:Setujui harga","customers:Lihat","finance:Lihat","finance:Catat pembayaran","finance:Kelola piutang","finance:Terbitkan invoice","finance:Rekonsiliasi","documents:Lihat","documents:Buat dokumen","documents:Unduh PDF","reports:Lihat"] },
  { id: "warehouse_operator", name: "Warehouse Operator", description: "Operasional stok, gudang, dan penerimaan barang", system: true, members: 4, permissions: ["dashboard:Lihat","products:Lihat","inventory:Lihat","inventory:Mutasi stok","inventory:Stock opname","inventory:Kelola PO","inventory:Kelola supplier","delivery:Lihat","delivery:Ubah status"] },
  { id: "viewer", name: "Viewer", description: "Akses baca tanpa tindakan perubahan", system: true, members: 2, permissions: ["dashboard:Lihat","orders:Lihat","products:Lihat","pricing:Lihat","customers:Lihat","inventory:Lihat","delivery:Lihat","finance:Lihat","documents:Lihat","reports:Lihat","system:Lihat audit log"] },
];
export function UserAccessPage({ notify }: { notify: (s: string) => void }) {
  const [tab, setTab] = useState("Pengguna");
  const [roles, setRoles] = useState(initialAccessRoles);
  const [selectedRole, setSelectedRole] = useState("super_admin");
  const [users, setUsers] = useState([
    { id: "USR-001", name: "Fajar Setiawan", email: "fajar@pasari.id", role: "Super Admin", branch: "Head Office · Jakarta", status: "Aktif", last: "Baru saja" },
    { id: "USR-002", name: "Nadia Putri", email: "nadia@pasari.id", role: "Sales Manager", branch: "Head Office · Jakarta", status: "Aktif", last: "08 Des 2026, 09:42" },
    { id: "USR-003", name: "Rizal Maulana", email: "rizal@pasari.id", role: "Pricing Manager", branch: "Head Office · Jakarta", status: "Aktif", last: "08 Des 2026, 08:15" },
    { id: "USR-004", name: "Dewi Anggraini", email: "dewi@pasari.id", role: "Finance Manager", branch: "Head Office · Jakarta", status: "Aktif", last: "07 Des 2026, 17:30" },
    { id: "USR-005", name: "Agus Saputra", email: "agus@pasari.id", role: "Warehouse Operator", branch: "Gudang · Bekasi", status: "Undangan", last: "Belum pernah" },
    { id: "USR-006", name: "Siti Rahma", email: "siti@pasari.id", role: "Viewer", branch: "Cabang · Depok", status: "Nonaktif", last: "01 Des 2026, 12:11" },
  ]);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState("Viewer");
  const [userBranch, setUserBranch] = useState("Head Office · Jakarta");
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const activeRole = roles.find(r => r.id === selectedRole) || roles[0];
  const togglePermission = (key: string) => {
    if (selectedRole === "super_admin") { notify("Izin Super Admin dilindungi dan tidak dapat dicabut"); return; }
    setRoles(prev => prev.map(r => r.id === selectedRole ? { ...r, permissions: r.permissions.includes(key) ? r.permissions.filter(x => x !== key) : [...r.permissions, key] } : r));
  };
  const addRole = () => {
    if (!roleName.trim()) { notify("Nama role wajib diisi"); return; }
    if (hasDuplicateRoleName(roles, roleName)) { notify("Nama role sudah digunakan"); return; }
    const id = `custom_${Date.now()}_${roles.length}`;
    setRoles(prev => [...prev, { id, name: roleName.trim(), description: roleDescription.trim() || "Role khusus PASARI", system: false, members: 0, permissions: [] }]);
    setSelectedRole(id); setRoleName(""); setRoleDescription(""); setTab("Permission Matrix"); notify("Role baru dibuat sebagai draft konfigurasi");
  };
  const resetUserForm = () => { setEditingUserId(null); setUserName(""); setUserEmail(""); setUserRole("Viewer"); setUserBranch("Head Office · Jakarta"); };
  const addUser = () => {
    const normalizedEmail = normalizeEmail(userEmail);
    if (!userName.trim() || !isValidWorkEmail(normalizedEmail)) { notify("Nama dan email valid wajib diisi"); return; }
    if (hasDuplicateEmail(users, normalizedEmail, editingUserId || undefined)) { notify("Email sudah terdaftar pada pengguna lain"); return; }
    if (!roles.some(r => r.name === userRole)) { notify("Role tidak ditemukan. Pilih role yang masih tersedia"); return; }
    if (editingUserId) {
      const previousUser = users.find(u => u.id === editingUserId);
      if (!previousUser) { notify("Pengguna tidak ditemukan"); resetUserForm(); setTab("Pengguna"); return; }
      if (previousUser.role === "Super Admin" && userRole !== "Super Admin" && isLastActiveSuperAdmin(users, editingUserId)) { notify("Tidak dapat memindahkan satu-satunya Super Admin aktif"); return; }
      setUsers(prev => prev.map(u => u.id === editingUserId ? { ...u, name: userName.trim(), email: normalizedEmail, role: userRole, branch: userBranch } : u));
      setEditingUserId(null); notify("Data pengguna diperbarui (simulasi)");
    } else {
      setUsers(prev => [{ id: nextUserId(prev), name: userName.trim(), email: normalizedEmail, role: userRole, branch: userBranch, status: "Undangan", last: "Belum pernah" }, ...prev]);
      notify("Undangan pengguna dibuat (simulasi)");
    }
    resetUserForm(); setTab("Pengguna");
  };
  const changeUserStatus = (id: string) => {
    const target = users.find(u => u.id === id);
    if (!target) return;
    if (isLastActiveSuperAdmin(users, id)) { notify("Akun Super Admin aktif terakhir tidak dapat dinonaktifkan"); return; }
    setUsers(prev => prev.map(u => u.id === id ? { ...u, status: u.status === "Nonaktif" ? "Aktif" : "Nonaktif" } : u));
    notify(target.status === "Nonaktif" ? "Pengguna diaktifkan (simulasi)" : "Pengguna dinonaktifkan (simulasi)");
  };
  const filteredUsers = users.filter(u => `${u.name} ${u.email} ${u.role} ${u.branch}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="access-page">
    <Title title="Users & Permissions" desc="Kelola identitas tim, role, dan izin akses hingga tingkat tindakan di setiap modul PASARI." actions={<><button className="btn-secondary" onClick={() => notify("Audit akses diekspor (mock)")}> <Download size={14}/> Ekspor akses</button><button className="btn-primary" onClick={() => setTab("Tambah Pengguna") }><UserPlus size={15}/> Tambah pengguna</button></>} />
    <div className="access-stats"><div><span>Total pengguna</span><b>{users.length}</b><small>Seluruh cabang</small></div><div><span>Pengguna aktif</span><b>{users.filter(u=>u.status==="Aktif").length}</b><small>Akun dapat mengakses sistem</small></div><div><span>Undangan tertunda</span><b>{users.filter(u=>u.status==="Undangan").length}</b><small>Menunggu aktivasi</small></div><div><span>Role tersedia</span><b>{roles.length}</b><small>{roles.filter(r=>!r.system).length} role kustom</small></div></div>
    <div className="access-tabs">{["Pengguna","Roles","Permission Matrix","Tambah Pengguna"].map(t=><button key={t} className={tab===t?"selected":""} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {tab === "Pengguna" && <><div className="panel access-toolbar"><div><h3>Direktori pengguna</h3><p>Kelola akun staf dan akses operasional per lokasi.</p></div><input placeholder="Cari nama, email, role..." value={search} onChange={e=>setSearch(e.target.value)}/></div><div className="panel access-table-wrap"><table className="access-table"><thead><tr><th>Pengguna</th><th>Role</th><th>Lokasi akses</th><th>Status</th><th>Terakhir aktif</th><th>Tindakan</th></tr></thead><tbody>{filteredUsers.map(u=><tr key={u.id}><td data-label="Pengguna"><b>{u.name}</b><small>{u.email} · {u.id}</small></td><td data-label="Role">{u.role}</td><td data-label="Lokasi akses">{u.branch}</td><td data-label="Status"><span className={`access-status ${u.status.toLowerCase()}`}>{u.status}</span></td><td data-label="Terakhir aktif">{u.last}</td><td data-label="Tindakan"><button className="access-link" onClick={()=>{setEditingUserId(u.id);setUserName(u.name);setUserEmail(u.email);setUserRole(u.role);setUserBranch(u.branch);setTab("Tambah Pengguna")}}>Edit</button><button className="access-link danger" onClick={()=>changeUserStatus(u.id)}>{u.status === "Nonaktif" ? "Aktifkan" : "Nonaktifkan"}</button></td></tr>)}{filteredUsers.length===0&&<tr><td colSpan={6} className="access-empty">Tidak ada pengguna yang cocok dengan pencarian.</td></tr>}</tbody></table></div></>}
    {tab === "Roles" && <div className="role-layout"><div className="panel role-list"><div className="panel-head"><div><h3>Role & jabatan</h3><p>Role bawaan dan role kustom organisasi.</p></div><button className="btn-primary" onClick={()=>setTab("Buat Role")}><Plus size={14}/> Buat role</button></div>{roles.map(r=><button key={r.id} className={`role-option ${selectedRole===r.id?"active":""}`} onClick={()=>setSelectedRole(r.id)}><span className="role-symbol"><ShieldCheck size={17}/></span><span><b>{r.name}</b><small>{r.description}</small></span><i>{users.filter(u=>u.role===r.name).length}</i></button>)}</div><div className="panel role-summary"><div className="role-summary-icon"><ShieldCheck size={24}/></div><span className="eyebrow-admin">DETAIL ROLE</span><h2>{activeRole.name}</h2><p>{activeRole.description}</p><div className="role-summary-stats"><div><b>{users.filter(u=>u.role===activeRole.name).length}</b><small>Pengguna</small></div><div><b>{activeRole.permissions.length}</b><small>Izin aktif</small></div><div><b>{activeRole.system?"Sistem":"Kustom"}</b><small>Tipe role</small></div></div><button className="btn-primary" onClick={()=>setTab("Permission Matrix")}>Atur permission <ArrowRight size={14}/></button>{!activeRole.system&&<button className="btn-danger" onClick={()=>{if(users.some(u=>u.role===activeRole.name)){notify("Role masih digunakan pengguna. Pindahkan anggota sebelum menghapus role.");return}setRoles(prev=>prev.filter(r=>r.id!==activeRole.id));setSelectedRole("super_admin");notify("Role kustom dihapus")}}>Hapus role</button>}</div></div>}
    {tab === "Permission Matrix" && <><div className="panel matrix-heading"><div><span className="eyebrow-admin">PERMISSION GOVERNANCE</span><h3>Permission Matrix</h3><p>Pilih role, lalu tentukan tindakan yang boleh dilakukan pada setiap modul.</p></div><SelectDropdown className="admin-select" ariaLabel="Pilih role permission matrix" value={selectedRole} onChange={setSelectedRole} options={roles.map(r=>({value:r.id,label:r.name}))}/></div><div className="panel matrix-panel"><div className="matrix-role-bar"><div><b>{activeRole.name}</b><small>{activeRole.permissions.length} izin aktif · {activeRole.system?"Role sistem":"Role kustom"}{selectedRole==="super_admin"?" · Izin inti dilindungi":""}</small></div><div><button className="btn-secondary" disabled={selectedRole==="super_admin"} onClick={()=>setRoles(prev=>prev.map(r=>r.id===selectedRole?{...r,permissions:[]}:r))}>Cabut semua</button><button className="btn-secondary" disabled={selectedRole==="super_admin"} onClick={()=>setRoles(prev=>prev.map(r=>r.id===selectedRole?{...r,permissions:accessModules.flatMap(m=>m.actions.map(a=>`${m.key}:${a}`))}:r))}>Pilih semua</button></div></div><div className="matrix-scroll"><table className="matrix-table"><thead><tr><th>Modul</th><th>Tindakan</th><th>Akses</th></tr></thead><tbody>{accessModules.map(m=><tr key={m.key}><td><b>{m.name}</b><small>{m.key.toUpperCase()}</small></td><td><div className="permission-chips">{m.actions.map(a=>{const key=`${m.key}:${a}`;return <label key={key} className={activeRole.permissions.includes(key)?"granted":""}><input type="checkbox" checked={activeRole.permissions.includes(key)} disabled={selectedRole==="super_admin"} onChange={()=>togglePermission(key)}/>{a}</label>})}</div></td><td><span className="permission-count">{m.actions.filter(a=>activeRole.permissions.includes(`${m.key}:${a}`)).length}/{m.actions.length}</span></td></tr>)}</tbody></table></div><div className="matrix-footer"><span>Perubahan hanya tersimpan pada state demo browser.</span><button className="btn-primary" onClick={()=>notify(`Konfigurasi ${activeRole.name} disimpan pada simulasi`)}><Check size={14}/> Simpan konfigurasi</button></div></div></>}
    {(tab === "Tambah Pengguna" || tab === "Buat Role") && <div className="panel access-form-panel"><div><span className="eyebrow-admin">{tab === "Buat Role"?"ROLE CONFIGURATION":"USER DIRECTORY"}</span><h3>{tab === "Buat Role"?"Buat role baru":editingUserId?"Edit pengguna":"Tambah / undang pengguna"}</h3><p>{tab === "Buat Role"?"Buat kelompok izin sesuai tanggung jawab tim PASARI.":"Undang anggota tim dan tentukan role serta cakupan lokasi."}</p></div>{tab === "Buat Role" ? <div className="access-form"><label>Nama role<input value={roleName} onChange={e=>setRoleName(e.target.value)} placeholder="Contoh: Branch Supervisor"/></label><label>Deskripsi<input value={roleDescription} onChange={e=>setRoleDescription(e.target.value)} placeholder="Tanggung jawab dan batas akses role"/></label><div className="access-form-actions"><button className="btn-secondary" onClick={()=>setTab("Roles")}>Batal</button><button className="btn-primary" onClick={addRole}><Plus size={14}/> Buat role</button></div></div> : <div className="access-form"><label>Nama lengkap<input value={userName} onChange={e=>setUserName(e.target.value)} placeholder="Nama anggota tim"/></label><label>Email kerja<input type="email" value={userEmail} onChange={e=>setUserEmail(e.target.value)} placeholder="nama@pasari.id"/></label><label>Role<SelectDropdown className="admin-select" ariaLabel="Pilih role" value={userRole} onChange={setUserRole} options={roles.map(r=>({value:r.name,label:r.name}))}/></label><label>Lokasi / cakupan akses<SelectDropdown className="admin-select" ariaLabel="Pilih lokasi akses" value={userBranch} onChange={setUserBranch} options={["Head Office · Jakarta","Gudang · Bekasi","Cabang · Depok","Cabang · Bogor","Seluruh cabang"].map(b=>({value:b,label:b}))}/></label><div className="access-form-actions"><button className="btn-secondary" onClick={()=>{resetUserForm();setTab("Pengguna")}}>Batal</button><button className="btn-primary" onClick={addUser}>{editingUserId?<><Check size={14}/> Simpan perubahan</>:<><Mail size={14}/> Kirim undangan</>}</button></div></div>}</div>}
    <div className="access-security-note"><ShieldCheck size={17}/><span><b>Prinsip keamanan</b><small>Gunakan least privilege, pemisahan tugas (maker-checker), pembatasan cabang/gudang, dan audit setiap perubahan role maupun izin.</small></span></div>
  </div>;
}

