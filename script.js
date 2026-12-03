const WHATSAPP_NUMBER = "62 823-1575-8446"; // Isi dengan nomor WhatsApp format internasional, contoh: 6281234567890
let products = [];
let activeCategory = "Semua";
const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
const filters = document.getElementById("filters");
const count = document.getElementById("resultCount");
const empty = document.getElementById("emptyState");
const modal = document.getElementById("productModal");

function waLink(message="Halo Kitchen Reborn, saya ingin bertanya tentang produk.") {
  return WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}` : "https://wa.me/";
}
document.getElementById("contactLink").href = waLink();
document.getElementById("year").textContent = new Date().getFullYear();

function renderFilters() {
  const cats = ["Semua", ...new Set(products.map(p=>p.category))];
  filters.innerHTML = cats.map(c=>`<button class="filter ${c===activeCategory?'active':''}" data-category="${c}">${c==="Semua"?"Semua Produk":c}</button>`).join("");
}
function renderProducts() {
  const q = search.value.trim().toLowerCase();
  const shown = products.filter(p=>(activeCategory==="Semua"||p.category===activeCategory) && (p.name.toLowerCase().includes(q)||p.category.toLowerCase().includes(q)));
  count.textContent = `Menampilkan ${shown.length} dari ${products.length} produk`;
  empty.hidden = shown.length !== 0;
  grid.innerHTML = shown.map(p=>`<article class="product-card" data-id="${p.id}" tabindex="0" role="button" aria-label="Lihat ${p.name}">
    <div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="product-tag">KITCHEN REBORN</span></div>
    <div class="product-info"><span class="product-category">${p.category}</span><h3>${p.name}</h3><div class="product-bottom"><b>Detail</b><span>></span></div></div>
  </article>`).join("");
}
function openProduct(id) {
  const p=products.find(x=>x.id===Number(id)); if(!p)return;
  document.getElementById("modalImage").src=p.image;
  document.getElementById("modalImage").alt=p.name;
  document.getElementById("modalName").textContent=p.name;
  document.getElementById("modalCategory").textContent=p.category;
  document.getElementById("modalDescription").textContent=p.description;
  document.getElementById("modalContact").href=waLink(`Halo Kitchen Reborn, saya ingin bertanya tentang ${p.name}. Mohon informasi harga, spesifikasi, dan ketersediaannya.`);
  modal.classList.add("open"); modal.setAttribute("aria-hidden","false"); document.body.style.overflow="hidden";
}
function closeModal(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");document.body.style.overflow="";}
filters.addEventListener("click",e=>{const b=e.target.closest("button[data-category]");if(!b)return;activeCategory=b.dataset.category;renderFilters();renderProducts();});
search.addEventListener("input",renderProducts);
grid.addEventListener("click",e=>{const card=e.target.closest(".product-card");if(card)openProduct(card.dataset.id);});
grid.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList.contains("product-card")){e.preventDefault();openProduct(e.target.dataset.id);}});
modal.addEventListener("click",e=>{if(e.target.hasAttribute("data-close"))closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();search.focus();}});
document.getElementById("menuToggle").addEventListener("click",()=>document.getElementById("nav").classList.toggle("show"));
document.querySelectorAll("#nav a").forEach(a=>a.addEventListener("click",()=>document.getElementById("nav").classList.remove("show")));

fetch("products.json").then(r=>{if(!r.ok)throw new Error("Gagal memuat katalog");return r.json();}).then(data=>{products=data;renderFilters();renderProducts();}).catch(()=>{count.textContent="Katalog belum dapat dimuat. Jalankan website melalui server lokal.";});
