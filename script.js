const WHATSAPP_NUMBER = "6282315758446";

let products = [];
let activeCategory = "Semua";
let catalogPage = 0;

const PRODUCTS_PER_PAGE = 8;

const grid = document.getElementById("productGrid");
const search = document.getElementById("searchInput");
const filters = document.getElementById("filters");
const count = document.getElementById("resultCount");
const empty = document.getElementById("emptyState");
const modal = document.getElementById("productModal");
let lastFocusedElement = null;

// ZOOM DAN GESER GAMBAR PRODUK PADA MODAL
const modalImage = document.getElementById("modalImage");

let imageScale = 1;
let imageX = 0;
let imageY = 0;

const imagePointers = new Map();

let dragStartX = 0;
let dragStartY = 0;
let pinchStartDistance = 0;
let pinchStartScale = 1;

function applyImageTransform() {
  modalImage.style.transform =
    `translate(${imageX}px, ${imageY}px) scale(${imageScale})`;
}

function resetProductImageZoom() {
  imageScale = 1;
  imageX = 0;
  imageY = 0;

  imagePointers.clear();
  pinchStartDistance = 0;

  applyImageTransform();
}

function getPointerDistance() {
  const points = [...imagePointers.values()];

  if (points.length < 2) return 0;

  return Math.hypot(
    points[0].x - points[1].x,
    points[0].y - points[1].y
  );
}

modalImage.style.transformOrigin = "center center";
modalImage.style.willChange = "transform";

modalImage.addEventListener("pointerdown", (event) => {
  event.preventDefault();

  modalImage.setPointerCapture(event.pointerId);

  imagePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY,
  });

  if (imagePointers.size === 1) {
    dragStartX = event.clientX - imageX;
    dragStartY = event.clientY - imageY;
  }

  if (imagePointers.size === 2) {
    pinchStartDistance = getPointerDistance();
    pinchStartScale = imageScale;
  }
});

modalImage.addEventListener("pointermove", (event) => {
  if (!imagePointers.has(event.pointerId)) return;

  imagePointers.set(event.pointerId, {
    x: event.clientX,
    y: event.clientY,
  });

  if (imagePointers.size >= 2) {
    const distance = getPointerDistance();

    if (pinchStartDistance > 0) {
      imageScale = Math.max(
        1,
        Math.min(
          4,
          pinchStartScale * distance / pinchStartDistance
        )
      );

      applyImageTransform();
    }

    return;
  }

  if (imageScale > 1) {
    imageX = event.clientX - dragStartX;
    imageY = event.clientY - dragStartY;

    applyImageTransform();
  }
});

function endImagePointer(event) {
  imagePointers.delete(event.pointerId);

  if (imagePointers.size === 1) {
    const remainingPointer = [...imagePointers.values()][0];

    dragStartX = remainingPointer.x - imageX;
    dragStartY = remainingPointer.y - imageY;
  }

  if (imagePointers.size < 2) {
    pinchStartDistance = 0;
  }
}

modalImage.addEventListener("pointerup", endImagePointer);
modalImage.addEventListener("pointercancel", endImagePointer);

modalImage.addEventListener("lostpointercapture", (event) => {
  imagePointers.delete(event.pointerId);
});

modalImage.addEventListener("wheel", (event) => {
  event.preventDefault();

  imageScale = Math.max(
    1,
    Math.min(
      4,
      imageScale + (event.deltaY < 0 ? 0.2 : -0.2)
    )
  );

  if (imageScale === 1) {
    imageX = 0;
    imageY = 0;
  }

  applyImageTransform();
}, { passive: false });

// Klik dua kali untuk memperbesar atau mengembalikan ukuran
modalImage.addEventListener("dblclick", () => {
  if (imageScale > 1) {
    resetProductImageZoom();
  } else {
    imageScale = 2;
    applyImageTransform();
  }
});

function waLink(
  message = "Halo Kitchen Reborn, saya ingin bertanya tentang produk."
) {
  return WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
    : "https://wa.me/";
}

document.getElementById("contactLink").href = waLink();
document.getElementById("year").textContent = new Date().getFullYear();

// HERO CAROUSEL
const heroSlides = [...document.querySelectorAll(".hero-slide")];
const heroIndicators = [
  ...document.querySelectorAll(".hero-carousel-indicators button"),
];

let activeHeroIndex = 0;

function showHeroSlide(index) {
  if (heroSlides.length === 0) return;

  activeHeroIndex = (index + heroSlides.length) % heroSlides.length;

  heroSlides.forEach((slide, i) => {
    slide.classList.toggle("active", i === activeHeroIndex);
  });

  heroIndicators.forEach((indicator, i) => {
    indicator.classList.toggle("active", i === activeHeroIndex);

    if (i === activeHeroIndex) {
      indicator.setAttribute("aria-current", "true");
    } else {
      indicator.removeAttribute("aria-current");
    }
  });
}

heroIndicators.forEach((indicator, i) => {
  indicator.addEventListener("click", () => showHeroSlide(i));
});

const heroSlidesContainer = document.querySelector(".hero-slides");
let swipeStart = null;

if (heroSlidesContainer) {
  heroSlidesContainer.addEventListener("pointerdown", (event) => {
    swipeStart = {
      x: event.clientX,
      y: event.clientY,
    };
  });

  heroSlidesContainer.addEventListener("pointerup", (event) => {
    if (!swipeStart) return;

    const deltaX = event.clientX - swipeStart.x;
    const deltaY = event.clientY - swipeStart.y;

    swipeStart = null;

    if (
      Math.abs(deltaX) < 40 ||
      Math.abs(deltaX) <= Math.abs(deltaY)
    ) {
      return;
    }

    showHeroSlide(activeHeroIndex + (deltaX < 0 ? 1 : -1));
  });

  heroSlidesContainer.addEventListener("pointercancel", () => {
    swipeStart = null;
  });
}

if (heroSlides.length > 1) {
  window.setInterval(() => {
    showHeroSlide(activeHeroIndex + 1);
  }, 4000);
}

// FILTER KATEGORI
function renderFilters() {
  const categories = [
    "Semua",
    ...new Set(products.map((product) => product.category)),
  ];

  filters.innerHTML = categories
    .map(
      (category) => `
        <button
          class="filter ${
            category === activeCategory ? "active" : ""
          }"
          data-category="${category}"
        >
          ${category === "Semua" ? "Semua Produk" : category}
        </button>
      `
    )
    .join("");
}

// MENDAPATKAN PRODUK SESUAI PENCARIAN DAN FILTER
function getFilteredProducts() {
  const keyword = search.value.trim().toLowerCase();

  return products.filter((product) => {
    const matchesCategory =
      activeCategory === "Semua" ||
      product.category === activeCategory;

    const matchesSearch =
      product.name.toLowerCase().includes(keyword) ||
      product.category.toLowerCase().includes(keyword);

    return matchesCategory && matchesSearch;
  });
}

// RENDER KATALOG MAKSIMAL 8 PRODUK
function renderProducts() {
  const filteredProducts = getFilteredProducts();

  const pageCount = Math.ceil(
    filteredProducts.length / PRODUCTS_PER_PAGE
  );

  catalogPage = pageCount
    ? Math.min(catalogPage, pageCount - 1)
    : 0;

  const start = catalogPage * PRODUCTS_PER_PAGE;

  const currentProducts = filteredProducts.slice(
    start,
    start + PRODUCTS_PER_PAGE
  );

  if (filteredProducts.length > 0) {
    count.textContent =
      `Menampilkan ${start + 1}–` +
      `${Math.min(start + PRODUCTS_PER_PAGE, filteredProducts.length)} ` +
      `dari ${filteredProducts.length} produk`;
  } else {
    count.textContent = `Menampilkan 0 dari ${products.length} produk`;
  }

  empty.hidden = filteredProducts.length !== 0;

  grid.innerHTML = currentProducts
    .map(
      (product) => `
        <article
          class="product-card"
          data-id="${product.id}"
          tabindex="0"
          role="button"
          aria-label="Lihat ${product.name}"
        >
          <div class="product-image">
            <img
              src="${product.image}"
              alt="${product.name}"
              loading="lazy"
            >
          </div>

          <div class="product-info">
            <span class="product-category">
              ${product.category}
            </span>

            <h3>${product.name}</h3>

            <div class="product-bottom">
              <b>Detail</b>
              <span aria-hidden="true">›</span>
            </div>
          </div>
        </article>
      `
    )
    .join("");

  // INDIKATOR HALAMAN
  const pagination = document.getElementById("catalogPagination");

  pagination.innerHTML =
    pageCount > 1
      ? Array.from(
          { length: pageCount },
          (_, index) => `
            <button
              type="button"
              class="catalog-page ${
                index === catalogPage ? "active" : ""
              }"
              data-page="${index}"
              aria-label="Halaman ${index + 1}"
              ${
                index === catalogPage
                  ? 'aria-current="page"'
                  : ""
              }
            ></button>
          `
        ).join("")
      : "";

  // STATUS TOMBOL PANAH
  document.getElementById("catalogPrev").disabled =
    catalogPage === 0;

  document.getElementById("catalogNext").disabled =
    pageCount <= 1 || catalogPage >= pageCount - 1;
}

// MEMBUKA DETAIL PRODUK
function openProduct(id) {
  lastFocusedElement = document.activeElement;
  const product = products.find(
    (item) => item.id === Number(id)
  );

  if (!product) return;

  modalImage.src = product.image;
  modalImage.alt = product.name;

resetProductImageZoom();

  document.getElementById("modalName").textContent =
    product.name;

  document.getElementById("modalCategory").textContent =
    product.category;

  document.getElementById("modalDescription").textContent =
    product.description;

  document.getElementById("modalContact").href = waLink(
    `Halo Kitchen Reborn, saya ingin bertanya tentang ${product.name}. ` +
    "Mohon informasi harga, spesifikasi, dan ketersediaannya."
  );

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");

  document.body.style.overflow = "hidden";

  modal.querySelector(".modal-close").focus();
}

// MENUTUP DETAIL PRODUK
function closeModal() {
  if (!modal.classList.contains("open")) return;

  // Kembalikan fokus sebelum modal disembunyikan.
  if (lastFocusedElement && lastFocusedElement.isConnected) {
    lastFocusedElement.focus();
  }

  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";

  lastFocusedElement = null;
}

// EVENT FILTER
filters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-category]");

  if (!button) return;

  activeCategory = button.dataset.category;
  catalogPage = 0;

  renderFilters();
  renderProducts();
});

// EVENT PENCARIAN
search.addEventListener("input", () => {
  catalogPage = 0;
  renderProducts();
});

// TOMBOL PRODUK SEBELUMNYA
document.getElementById("catalogPrev").addEventListener(
  "click",
  () => {
    if (catalogPage > 0) {
      catalogPage--;
      renderProducts();
    }
  }
);

// TOMBOL PRODUK BERIKUTNYA
document.getElementById("catalogNext").addEventListener(
  "click",
  () => {
    const filteredProducts = getFilteredProducts();

    if (
      (catalogPage + 1) * PRODUCTS_PER_PAGE <
      filteredProducts.length
    ) {
      catalogPage++;
      renderProducts();
    }
  }
);

// KLIK INDIKATOR HALAMAN
document
  .getElementById("catalogPagination")
  .addEventListener("click", (event) => {
    const button = event.target.closest("button[data-page]");

    if (!button) return;

    catalogPage = Number(button.dataset.page);
    renderProducts();
  });

// KLIK KARTU PRODUK
grid.addEventListener("click", (event) => {
  const card = event.target.closest(".product-card");

  if (card) {
    openProduct(card.dataset.id);
  }
});

// AKSESIBILITAS KARTU DENGAN KEYBOARD
grid.addEventListener("keydown", (event) => {
  if (
    (event.key === "Enter" || event.key === " ") &&
    event.target.classList.contains("product-card")
  ) {
    event.preventDefault();
    openProduct(event.target.dataset.id);
  }
});

// MODAL: HANYA BACKDROP ATAU TOMBOL TUTUP YANG MENUTUPNYA
modal.addEventListener("click", (event) => {
  if (event.target.closest("[data-close]")) {
    closeModal();
  }
});

// TUTUP DENGAN ESCAPE DAN PENCARIAN CTRL + K
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
  }

  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "k"
  ) {
    event.preventDefault();
    search.focus();
  }
});

// MENU MOBILE
document.getElementById("menuToggle").addEventListener(
  "click",
  () => {
    document.getElementById("nav").classList.toggle("show");
  }
);

document.querySelectorAll("#nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.getElementById("nav").classList.remove("show");
  });
});

// MEMUAT DATA PRODUK
fetch("products.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error("Gagal memuat katalog");
    }

    return response.json();
  })
  .then((data) => {
    products = data;

    renderFilters();
    renderProducts();
  })
  .catch(() => {
    count.textContent =
      "Katalog belum dapat dimuat. Jalankan website melalui server lokal.";
  });