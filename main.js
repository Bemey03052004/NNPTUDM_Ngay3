const API_URL = "https://api.escuelajs.co/api/v1/products";
const DEFAULT_IMAGE = "https://dummyimage.com/60x60/cccccc/000000&text=No+Img";
const STORAGE_KEY = "products_data";

let allProducts = [];
let filteredProducts = [];
let currentPage = 1;
const pageSize = 10;

let sortTitleAsc = true;
let sortPriceAsc = true;

document.addEventListener("DOMContentLoaded", () => {
    loadProducts();
    initSearch();
    initSort();
    initExport();
    initCreate();
});

/* ================= LOAD ================= */
function loadProducts() {
    // Check if we have cached data
    const cachedData = localStorage.getItem(STORAGE_KEY);
    if (cachedData) {
        allProducts = JSON.parse(cachedData);
        filteredProducts = [...allProducts];
        render();
    }

    // Fetch fresh data from API
    fetch(API_URL)
        .then(res => res.json())
        .then(data => {
            allProducts = data;
            filteredProducts = [...allProducts];
            // Save to localStorage
            localStorage.setItem(STORAGE_KEY, JSON.stringify(allProducts));
            render();
        })
        .catch(err => console.error(err));
}

/* ================= SAVE TO LOCAL STORAGE ================= */
function saveProductsToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allProducts));
}

/* ================= SEARCH ================= */
function initSearch() {
    document.getElementById("searchInput").addEventListener("input", e => {
        const keyword = e.target.value.toLowerCase().trim();

        filteredProducts = allProducts.filter(p =>
            p.title.toLowerCase().includes(keyword)
        );

        currentPage = 1;
        render();
    });
}

/* ================= SORT ================= */
function initSort() {
    document.getElementById("sortTitle").addEventListener("click", () => {
        filteredProducts.sort((a, b) =>
            sortTitleAsc
                ? a.title.localeCompare(b.title)
                : b.title.localeCompare(a.title)
        );

        sortTitleAsc = !sortTitleAsc;
        currentPage = 1;
        updateSortIcons("title");
        render();
    });

    document.getElementById("sortPrice").addEventListener("click", () => {
        filteredProducts.sort((a, b) =>
            sortPriceAsc ? a.price - b.price : b.price - a.price
        );

        sortPriceAsc = !sortPriceAsc;
        currentPage = 1;
        updateSortIcons("price");
        render();
    });
}

function updateSortIcons(type) {
    document.getElementById("titleSortIcon").textContent = "⇅";
    document.getElementById("priceSortIcon").textContent = "⇅";

    if (type === "title") {
        document.getElementById("titleSortIcon").textContent =
            sortTitleAsc ? "▲" : "▼";
    }
    if (type === "price") {
        document.getElementById("priceSortIcon").textContent =
            sortPriceAsc ? "▲" : "▼";
    }
}

/* ================= RENDER ================= */
function render() {
    renderTable();
    renderPagination();
    initTooltips();
}

/* ================= TABLE ================= */
function renderTable() {
    const tableBody = document.getElementById("productTable");
    tableBody.innerHTML = "";

    const start = (currentPage - 1) * pageSize;
    const pageData = filteredProducts.slice(start, start + pageSize);

    if (pageData.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted">Không có dữ liệu</td>
            </tr>`;
        return;
    }

   pageData.forEach(product => {
    const row = document.createElement("tr");

    row.addEventListener("click", () => openModal(product));

    row.setAttribute("data-bs-toggle", "tooltip");
    row.setAttribute("data-bs-title", product.description || "No description");

    row.innerHTML = `
        <td class="text-center">${product.id}</td>
        <td>${product.title}</td>
        <td class="text-center">$${product.price}</td>
        <td class="text-center">${product.category?.name ?? "N/A"}</td>
        <td class="text-center">
            <img src="${getImage(product.images)}" class="product-img">
        </td>
    `;

    tableBody.appendChild(row);
});

}

/* ================= PAGINATION ================= */
function renderPagination() {
    const totalPages = Math.ceil(filteredProducts.length / pageSize);
    const pagination = document.getElementById("pagination");
    pagination.innerHTML = "";

    if (totalPages <= 1) return;

    pagination.appendChild(createPageItem("Prev", currentPage === 1, () => {
        currentPage--;
        render();
    }));

    for (let i = 1; i <= totalPages; i++) {
        pagination.appendChild(
            createPageItem(i, false, () => {
                currentPage = i;
                render();
            }, i === currentPage)
        );
    }

    pagination.appendChild(createPageItem("Next", currentPage === totalPages, () => {
        currentPage++;
        render();
    }));
}

function createPageItem(text, disabled, onClick, active = false) {
    const li = document.createElement("li");
    li.className = `page-item ${disabled ? "disabled" : ""} ${active ? "active" : ""}`;

    const a = document.createElement("a");
    a.className = "page-link";
    a.href = "#";
    a.textContent = text;

    a.onclick = e => {
        e.preventDefault();
        if (!disabled) onClick();
    };

    li.appendChild(a);
    return li;
}

/* ================= EXPORT CSV ================= */
function initExport() {
    document.getElementById("exportBtn").addEventListener("click", exportToCSV);
}

function exportToCSV() {
    if (filteredProducts.length === 0) {
        alert("Không có dữ liệu để xuất!");
        return;
    }

    // CSV Header
    const headers = ["ID", "Title", "Price ($)", "Category", "Description"];
    const rows = [];

    // Add headers
    rows.push(headers.map(h => `"${h}"`).join(","));

    // Add data rows
    filteredProducts.forEach(product => {
        const row = [
            product.id,
            `"${(product.title || "").replace(/"/g, '""')}"`,
            product.price,
            `"${(product.category?.name || "N/A").replace(/"/g, '""')}"`,
            `"${(product.description || "").replace(/"/g, '""').substring(0, 100)}"`
        ];
        rows.push(row.join(","));
    });

    // Create CSV content
    const csvContent = rows.join("\n");

    // Create blob and download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);

    link.setAttribute("href", url);
    link.setAttribute("download", `products_${new Date().getTime()}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/* ================= CREATE PRODUCT ================= */
function initCreate() {
    document.getElementById("createBtn").addEventListener("click", () => {
        // Clear form
        document.getElementById("createTitle").value = "";
        document.getElementById("createPrice").value = "";
        document.getElementById("createDescription").value = "";
        document.getElementById("createCategory").value = "";

        const modal = new bootstrap.Modal(document.getElementById("createModal"));
        modal.show();
    });
}

document.getElementById("btnCreate").addEventListener("click", () => {
    const title = document.getElementById("createTitle").value.trim();
    const price = Number(document.getElementById("createPrice").value);
    const description = document.getElementById("createDescription").value.trim();
    const categoryName = document.getElementById("createCategory").value.trim();

    // Validation
    if (!title || !price || !description || !categoryName) {
        alert("❌ Vui lòng điền tất cả các trường!");
        return;
    }

    const newProduct = {
        title,
        price,
        description,
        category: {
            name: categoryName
        }
    };

    fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(newProduct)
    })
    .then(res => res.json())
    .then(data => {
        alert("✅ Tạo sản phẩm thành công!");

        // Ensure product has all required fields
        const productToAdd = {
            id: data.id || Math.max(...allProducts.map(p => p.id || 0), 0) + 1,
            title: data.title || newProduct.title,
            price: data.price || newProduct.price,
            description: data.description || newProduct.description,
            category: data.category || { name: newProduct.category.name },
            images: data.images || []
        };

        // Add new product to local arrays
        allProducts.unshift(productToAdd);
        filteredProducts.unshift(productToAdd);

        // Save to localStorage
        saveProductsToStorage();

        bootstrap.Modal.getInstance(
            document.getElementById("createModal")
        ).hide();

        render();
    })
    .catch(err => {
        console.error(err);
        alert("❌ Tạo sản phẩm thất bại");
    });
});

/* ================= UTIL ================= */
function getImage(images) {
    if (!Array.isArray(images) || images.length === 0) return DEFAULT_IMAGE;
    const img = images[0];
    return img && img.startsWith("http") ? img : DEFAULT_IMAGE;
}

function initTooltips() {
    document.querySelectorAll('[data-bs-toggle="tooltip"]')
        .forEach(el => new bootstrap.Tooltip(el));
}

function openModal(product) {
    document.getElementById("modalProductId").value = product.id;
    document.getElementById("modalTitle").value = product.title;
    document.getElementById("modalPrice").value = product.price;
    document.getElementById("modalDescription").value = product.description;
    document.getElementById("modalCategory").value = product.category?.name ?? "";
    document.getElementById("modalImage").src = getImage(product.images);

    const modal = new bootstrap.Modal(document.getElementById("productModal"));
    modal.show();
}

document.getElementById("btnUpdate").addEventListener("click", () => {
    const id = document.getElementById("modalProductId").value;

    const updatedProduct = {
        title: document.getElementById("modalTitle").value,
        price: Number(document.getElementById("modalPrice").value),
        description: document.getElementById("modalDescription").value
    };

    fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(updatedProduct)
    })
    .then(res => res.json())
    .then(data => {
        alert("✅ Cập nhật thành công!");

        // Update both allProducts and filteredProducts at the same indices
        const indexAll = allProducts.findIndex(p => p.id == id);
        const indexFiltered = filteredProducts.findIndex(p => p.id == id);
        
        if (indexAll !== -1) {
            allProducts[indexAll] = { ...allProducts[indexAll], ...updatedProduct };
        }
        if (indexFiltered !== -1) {
            filteredProducts[indexFiltered] = { ...filteredProducts[indexFiltered], ...updatedProduct };
        }

        // Save to localStorage
        saveProductsToStorage();

        bootstrap.Modal.getInstance(
            document.getElementById("productModal")
        ).hide();

        render();
    })
    .catch(err => {
        console.error(err);
        alert("❌ Update thất bại");
    });
});

