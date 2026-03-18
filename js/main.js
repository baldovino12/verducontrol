// elementos del DOM
const form        = document.getElementById("sale-form");
const productInput = document.getElementById("product");
const priceInput  = document.getElementById("price");
const paidInput   = document.getElementById("paid");
const changeEl    = document.getElementById("change");
const salesList   = document.getElementById("sales-list");
const totalSalesEl = document.getElementById("total-sales");
const salesCountEl = document.getElementById("sales-count");
const avgSaleEl   = document.getElementById("avg-sale");
const maxSaleEl   = document.getElementById("max-sale");
const dateEl      = document.getElementById("current-date");
const badgeCount  = document.getElementById("badge-count");
const emptyTable  = document.getElementById("empty-table");
const toast       = document.getElementById("toast");
const toastMsg    = document.getElementById("toast-msg");
 
// clave del día para localStorage
const today    = new Date();
const todayKey = today.toISOString().split("T")[0];
 
// mostrar fecha
dateEl.textContent = today.toLocaleDateString("es-CO", {
  weekday: "long", day: "numeric", month: "long"
});
 
// reloj en vivo
function updateClock() {
  document.getElementById("clock").textContent = new Date().toLocaleTimeString("es-CO", {
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  });
}
updateClock();
setInterval(updateClock, 1000);
 
// cargar ventas guardadas
let sales = JSON.parse(localStorage.getItem("sales-" + todayKey)) || [];
 
// ---- GRÁFICA DE HORAS ----
 
// inicializar conteo de ventas por hora (de 6am a 9pm)
const hourLabels = [];
const hourData   = {};
for (let h = 6; h <= 21; h++) {
  const lbl = `${h}:00`;
  hourLabels.push(lbl);
  hourData[h] = 0;
}
 
// llenar con las ventas existentes
sales.forEach(s => {
  const h = parseInt(s.time.split(":")[0]);
  if (hourData[h] !== undefined) hourData[h] += s.price;
});
 
const ctx = document.getElementById("hourChart").getContext("2d");
const hourChart = new Chart(ctx, {
  type: "line",
  data: {
    labels: hourLabels,
    datasets: [{
      label: "Ventas ($)",
      data: Object.values(hourData),
      fill: true,
      tension: 0.4,
      borderColor: "#16a34a",
      backgroundColor: "rgba(22,163,74,.1)",
      pointBackgroundColor: "#16a34a",
      pointRadius: 4,
      pointHoverRadius: 6,
      borderWidth: 2.5
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        grid: { color: "rgba(0,0,0,.05)" },
        ticks: { font: { size: 10 }, color: "#6b7f73" }
      },
      y: {
        grid: { color: "rgba(0,0,0,.05)" },
        ticks: {
          font: { size: 10 }, color: "#6b7f73",
          callback: v => "$" + v.toLocaleString("es-CO")
        },
        beginAtZero: true
      }
    }
  }
});
 
// actualizar gráfica con la nueva venta
function updateChart(price) {
  const h = new Date().getHours();
  if (hourData[h] !== undefined) {
    hourData[h] += price;
    hourChart.data.datasets[0].data = Object.values(hourData);
    hourChart.update("active");
  }
}
 
// ---- CÁLCULO DEL CAMBIO ----
 
function updateChange() {
  const price = Number(priceInput.value);
  const paid  = Number(paidInput.value);
  const change = (price > 0 && paid >= price) ? paid - price : 0;
  changeEl.textContent = "$" + change.toLocaleString("es-CO");
 
  // pequeña animación de escala
  changeEl.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.1)" }, { transform: "scale(1)" }],
    { duration: 220 }
  );
}
 
priceInput.addEventListener("input", updateChange);
paidInput.addEventListener("input",  updateChange);
 
// ---- REGISTRAR VENTA ----
 
form.addEventListener("submit", e => {
  e.preventDefault();
 
  const product = productInput.value.trim();
  const price   = Number(priceInput.value);
  const paid    = Number(paidInput.value);
 
  if (!product || price <= 0 || paid < price) {
    shakeForm();
    return;
  }
 
  const sale = {
    id:      Date.now(),
    time:    new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }),
    product,
    price,
    paid,
    change:  paid - price
  };
 
  sales.push(sale);
  saveSales();
  addRowToTable(sale);
  updateSummary();
  updateChart(price);
  updateTopProducts();
  showToast(`${product} — $${price.toLocaleString("es-CO")}`);
 
  form.reset();
  changeEl.textContent = "$0";
  productInput.focus();
});
 
// ---- GUARDAR EN LOCALSTORAGE ----
 
function saveSales() {
  localStorage.setItem("sales-" + todayKey, JSON.stringify(sales));
}
 
// ---- AGREGAR FILA A LA TABLA ----
 
function addRowToTable(sale, prepend = false) {
  // ocultar mensaje de vacío
  emptyTable.classList.remove("show");
 
  const tr = document.createElement("tr");
  tr.classList.add("row-new");
  tr.innerHTML = `
    <td class="td-time">${sale.time}</td>
    <td class="td-product">${sale.product}</td>
    <td class="td-price">$${sale.price.toLocaleString("es-CO")}</td>
    <td>$${sale.paid.toLocaleString("es-CO")}</td>
    <td class="td-change">$${sale.change.toLocaleString("es-CO")}</td>
  `;
 
  if (prepend) {
    salesList.insertBefore(tr, salesList.firstChild);
  } else {
    salesList.appendChild(tr);
  }
}
 
// ---- RENDERIZAR TODA LA TABLA ----
 
function renderSales() {
  salesList.innerHTML = "";
 
  if (sales.length === 0) {
    emptyTable.classList.add("show");
    return;
  }
 
  // mostrar más recientes primero
  [...sales].reverse().forEach(sale => addRowToTable(sale));
}
 
// ---- RESUMEN: stats cards ----
 
function updateSummary() {
  if (sales.length === 0) {
    animateValue(totalSalesEl, 0, true);
    animateValue(salesCountEl, 0, false);
    animateValue(avgSaleEl,    0, true);
    animateValue(maxSaleEl,    0, true);
    badgeCount.textContent = "0";
    return;
  }
 
  const total   = sales.reduce((s, v) => s + v.price, 0);
  const avg     = Math.round(total / sales.length);
  const max     = Math.max(...sales.map(v => v.price));
 
  animateValue(totalSalesEl, total, true);
  animateValue(salesCountEl, sales.length, false);
  animateValue(avgSaleEl,    avg,   true);
  animateValue(maxSaleEl,    max,   true);
  badgeCount.textContent = sales.length;
}
 
// contador animado
function animateValue(el, target, isCurrency) {
  const start     = Number(el.textContent.replace(/\D/g, "")) || 0;
  const steps     = 25;
  const increment = Math.max(1, Math.floor((target - start) / steps));
  let   current   = start;
 
  const timer = setInterval(() => {
    current += increment;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = isCurrency
      ? "$" + current.toLocaleString("es-CO")
      : current;
  }, 20);
}
 
// ---- TOP PRODUCTOS ----
 
function updateTopProducts() {
  const counts = {};
  sales.forEach(s => {
    counts[s.product] = (counts[s.product] || 0) + 1;
  });
 
  const sorted = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
 
  const container = document.getElementById("top-products");
 
  if (sorted.length === 0) {
    container.innerHTML = '<div class="empty-top">Sin ventas aún</div>';
    return;
  }
 
  const rankClasses = ["gold", "silver", "bronze"];
 
  container.innerHTML = sorted.map(([name, count], i) => `
    <div class="top-item">
      <span class="top-rank ${rankClasses[i] || ""}">${i + 1}</span>
      <span class="top-name">${name}</span>
      <span class="top-count">${count}x</span>
    </div>
  `).join("");
}
 
// ---- TOAST ----
 
function showToast(msg) {
  toastMsg.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}
 
// ---- SHAKE EN ERROR ----
 
function shakeForm() {
  form.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-6px)" },
      { transform: "translateX(6px)" },
      { transform: "translateX(0)" }
    ],
    { duration: 300 }
  );
}
 
// ---- SIDEBAR MOBILE ----
 
document.getElementById("sidebar-toggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});
 
// inicio
renderSales();
updateSummary();
updateTopProducts();
