require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PRICING = {
  materials: {
    sable: { label: 'Sable', unit: 'tonne', price: 1000 },
    gravier: { label: 'Gravier', unit: 'tonne', price: 1300 },
    '12_24': { label: '12/24', unit: 'tonne', price: 250 },
    construction_gravelle: { label: 'Construction gravelle', unit: 'tonne', price: 200 },
    rachat_terre: { label: 'Rachat de terre', unit: 'tonne', price: 500 }
  },
  services: {
    semi_benne: { label: 'Location semi-remorque benne', unit: 'heure', price: 500 },
    tombereau_a25g: { label: 'Location tombereau A25G', unit: 'heure', price: 500 },
    transfert_machine: { label: 'Prestation transfert de machine', unit: 'forfait', price: 200 }
  }
};

function euro(amount) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR'
  }).format(amount);
}

function generateInvoiceNumber() {
  const date = new Date();
  const stamp = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
    String(date.getHours()).padStart(2, '0'),
    String(date.getMinutes()).padStart(2, '0'),
    String(date.getSeconds()).padStart(2, '0')
  ].join('');
  return `LM-${stamp}`;
}

function buildItems(body) {
  const items = [];

  for (const [key, cfg] of Object.entries(PRICING.materials)) {
    const qty = Number(body.materials?.[key] || 0);
    if (qty > 0) {
      items.push({
        category: 'Matériau',
        label: cfg.label,
        quantity: qty,
        unit: cfg.unit,
        unitPrice: cfg.price,
        total: qty * cfg.price
      });
    }
  }

  for (const [key, cfg] of Object.entries(PRICING.services)) {
    const qty = Number(body.services?.[key] || 0);
    if (qty > 0) {
      items.push({
        category: 'Prestation',
        label: cfg.label,
        quantity: qty,
        unit: cfg.unit,
        unitPrice: cfg.price,
        total: qty * cfg.price
      });
    }
  }

  return items;
}

app.get('/api/pricing', (req, res) => {
  res.json(PRICING);
});

app.post('/api/order', async (req, res) => {
  try {
    const { clientName, companyName, notes } = req.body || {};

    if (!clientName) {
      return res.status(400).json({
        error: 'Le nom de société est obligatoire.'
      });
    }

    const items = buildItems(req.body);

    if (!items.length) {
      return res.status(400).json({
        error: 'Ajoute au moins un produit ou une prestation.'
      });
    }

    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const invoiceNumber = generateInvoiceNumber();

    const lines = items.map(item =>
      `• **${item.label}** — ${item.quantity} ${item.unit}${item.quantity > 1 ? 's' : ''} × ${euro(item.unitPrice)} = **${euro(item.total)}**`
    );

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) {
      return res.status(500).json({
        error: 'Webhook Discord non configuré sur le serveur.'
      });
    }

    const embed = {
      title: `Nouvelle commande - ${invoiceNumber}`,
      color: 0xf0b323,
      fields: [
        {
          name: 'Client',
          value: `**Société :** ${companyName || clientName || 'La Metrie Terrassement'}`,
          inline: false
        },
        {
          name: 'Commande',
          value: lines.join('\n'),
          inline: false
        },
        {
          name: 'Total',
          value: `**${euro(subtotal)}**`,
          inline: false
        },
        {
          name: 'Notes',
          value: notes?.trim() ? notes.trim() : 'Aucune note',
          inline: false
        }
      ],
      footer: {
        text: `${process.env.COMPANY_NAME || 'La Metrie Terrassement'} • Facture automatique`
      },
      timestamp: new Date().toISOString()
    };

    const webhookPayload = {
      username: process.env.COMPANY_NAME || 'La Metrie Terrassement',
      embeds: [embed]
    };

    const discordResponse = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(webhookPayload)
    });

    if (!discordResponse.ok) {
      const txt = await discordResponse.text();
      return res.status(500).json({
        error: `Erreur Discord : ${txt}`
      });
    }

    res.json({
      ok: true,
      invoiceNumber,
      total: subtotal,
      formattedTotal: euro(subtotal)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: 'Erreur serveur lors de la création de la commande.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
