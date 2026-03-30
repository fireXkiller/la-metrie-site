const state = {
  pricing: null
};

const euro = (value) => new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR'
}).format(value);

async function loadPricing() {
  const response = await fetch('/api/pricing');
  state.pricing = await response.json();
  renderPricing();
  updateSummary();
}

function createItemCard(key, item, type) {
  const wrapper = document.createElement('div');
  wrapper.className = 'price-item';
  wrapper.innerHTML = `
    <h3>${item.label}</h3>
    <div class="price-meta">${euro(item.price)} / ${item.unit}</div>
    <div class="qty-row">
      <label>
        Quantité
        <input type="number" min="0" step="1" value="0" data-type="${type}" data-key="${key}" />
      </label>
    </div>
  `;
  return wrapper;
}

function renderPricing() {
  const materials = document.getElementById('materials');
  const services = document.getElementById('services');
  materials.innerHTML = '';
  services.innerHTML = '';

  Object.entries(state.pricing.materials).forEach(([key, item]) => {
    materials.appendChild(createItemCard(key, item, 'materials'));
  });

  Object.entries(state.pricing.services).forEach(([key, item]) => {
    services.appendChild(createItemCard(key, item, 'services'));
  });

  document.querySelectorAll('input[type="number"]').forEach(input => {
    input.addEventListener('input', updateSummary);
  });
}

function getFormData() {
  const materials = {};
  const services = {};

  document.querySelectorAll('input[type="number"]').forEach(input => {
    const type = input.dataset.type;
    const key = input.dataset.key;
    const value = Number(input.value || 0);
    if (type === 'materials') materials[key] = value;
    if (type === 'services') services[key] = value;
  });

  return {
    clientName: "La Metrie Carriere",
    companyName: "La Metrie Carriere",
    notes: document.getElementById('notes').value.trim(),
    materials,
    services
  };
}

function updateSummary() {
  if (!state.pricing) return;

  const data = getFormData();
  const linesEl = document.getElementById('summaryLines');
  const totalEl = document.getElementById('totalPrice');
  linesEl.innerHTML = '';

  let total = 0;

  for (const [key, qty] of Object.entries(data.materials)) {
    if (qty > 0) {
      const item = state.pricing.materials[key];
      const lineTotal = qty * item.price;
      total += lineTotal;

      const line = document.createElement('div');
      line.className = 'summary-line';
      line.innerHTML = `<span>${item.label} — ${qty} ${item.unit}${qty > 1 ? 's' : ''}</span><strong>${euro(lineTotal)}</strong>`;
      linesEl.appendChild(line);
    }
  }

  for (const [key, qty] of Object.entries(data.services)) {
    if (qty > 0) {
      const item = state.pricing.services[key];
      const lineTotal = qty * item.price;
      total += lineTotal;

      const line = document.createElement('div');
      line.className = 'summary-line';
      line.innerHTML = `<span>${item.label} — ${qty} ${item.unit}${qty > 1 ? 's' : ''}</span><strong>${euro(lineTotal)}</strong>`;
      linesEl.appendChild(line);
    }
  }

  if (!linesEl.children.length) {
    const empty = document.createElement('div');
    empty.className = 'summary-line';
    empty.innerHTML = `<span>Aucune ligne sélectionnée</span><strong>0,00 €</strong>`;
    linesEl.appendChild(empty);
  }

  totalEl.textContent = euro(total);
}

async function submitOrder() {
  const message = document.getElementById('message');
  const btn = document.getElementById('submitBtn');
  const data = getFormData();

  message.textContent = '';
  message.className = 'message';

  btn.disabled = true;
  btn.textContent = 'Envoi en cours...';

  try {
    const response = await fetch('/api/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || 'Erreur inconnue');
    }

    message.textContent = `Commande envoyée avec succès. Facture ${result.invoiceNumber} créée pour ${result.formattedTotal}.`;
    message.classList.add('success');
  } catch (error) {
    message.textContent = error.message;
    message.classList.add('error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Envoyer la commande';
  }
}

document.getElementById('submitBtn').addEventListener('click', submitOrder);
document.getElementById('notes').addEventListener('input', updateSummary);

loadPricing();
