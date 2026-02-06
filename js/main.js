// ELEMENTOS
const form = document.getElementById("sale-form");
const productInput = document.getElementById("product");
const priceInput = document.getElementById("price");
const paidInput = document.getElementById("paid");
const changeEl = document.getElementById("change");

const salesList = document.getElementById("sales-list");
const totalSalesEl = document.getElementById("total-sales");
const salesCountEl = document.getElementById("sales-count");
const dateEl = document.getElementById("current-date");

// FECHA ACTUAL
const today = new Date();
const todayKey = today.toISOString().split("T")[0];

dateEl.textContent = today.toLocaleDateString("es-CO", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric"
});

// LOCAL STORAGE
let sales = JSON.parse(localStorage.getItem("sales-" + todayKey)) || [];


//CALCULAR CAMBIO (CON ANIMACIÓN)

function updateChange() {
  const price = Number(priceInput.value);
  const paid = Number(paidInput.value);

  let change = 0;

  if (price > 0 && paid >= price) {
    change = paid - price;
    changeEl.textContent = `$${change.toLocaleString("es-CO")}`;
    changeEl.parentElement.classList.add("alert-success");
  } else {
    changeEl.textContent = "$0";
    changeEl.parentElement.classList.remove("alert-success");
  }

  changeEl.animate(
    [{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }],
    { duration: 250 }
  );
}

priceInput.addEventListener("input", updateChange);
paidInput.addEventListener("input", updateChange);

//REGISTRAR VENTA

form.addEventListener("submit", e => {
  e.preventDefault();

  const product = productInput.value.trim();
  const price = Number(priceInput.value);
  const paid = Number(paidInput.value);

  if (!product || price <= 0 || paid < price) {
    shakeForm();
    return;
  }

  const sale = {
    id: Date.now(),
    time: new Date().toLocaleTimeString("es-CO", {
      hour: "2-digit",
      minute: "2-digit"
    }),
    product,
    price,
    paid,
    change: paid - price
  };

  sales.push(sale);
  saveSales();
  renderSales(true);
  updateSummary(true);

  form.reset();
  changeEl.textContent = "$0";
});

//GUARDAR EN LOCALSTORAGE

function saveSales() {
  localStorage.setItem("sales-" + todayKey, JSON.stringify(sales));
}

//RENDER TABLA 
function renderSales(highlightLast = false) {
  salesList.innerHTML = "";

  sales.forEach((sale, index) => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${sale.time}</td>
      <td>${sale.product}</td>
      <td>$${sale.price.toLocaleString("es-CO")}</td>
      <td>$${sale.paid.toLocaleString("es-CO")}</td>
      <td>$${sale.change.toLocaleString("es-CO")}</td>
    `;

    if (highlightLast && index === sales.length - 1) {
      tr.classList.add("sale-added");
    }

    salesList.appendChild(tr);
  });
}

//RESUMEN DEL DÍA 

function updateSummary(animate = false) {
  const total = sales.reduce((sum, sale) => sum + sale.price, 0);

  animateValue(totalSalesEl, total);
  animateValue(salesCountEl, sales.length);
}

//CONTADOR
function animateValue(el, value) {
  const current = Number(el.textContent.replace(/\D/g, "")) || 0;
  const increment = Math.max(1, Math.floor((value - current) / 20));

  let temp = current;

  const timer = setInterval(() => {
    temp += increment;
    if (temp >= value) {
      temp = value;
      clearInterval(timer);
    }

    el.textContent =
      el.id === "sales-count"
        ? temp
        : `$${temp.toLocaleString("es-CO")}`;
  }, 20);
}

// SHAKE ERROR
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

renderSales();
updateSummary();
