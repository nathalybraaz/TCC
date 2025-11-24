const API = 'api/api.php';
const form = document.getElementById('addForm');
const itemsGrid = document.getElementById('itemsGrid');
const addMsg = document.getElementById('addMsg');

const selectors = {
  top: document.getElementById('tops-selector'),
  bottom: document.getElementById('bottoms-selector'),
  outer: document.getElementById('outer-selector'),
  shoes: document.getElementById('shoes-selector')
};

const savedLooksContainer = document.getElementById('savedLooks');
const searchInput = document.getElementById('searchInput');
const seasonFilter = document.getElementById('seasonFilter');
const onlyFavorites = document.getElementById('onlyFavorites');
const lookDisplay = document.getElementById('lookDisplay');
const saveLookBtn = document.getElementById('saveLookBtn');
const saveLookName = document.getElementById('saveLookName');
const themeToggle = document.getElementById('themeToggle');

let currentLook = { top: null, bottom: null, outer: null, shoes: null };
let allItems = [];

// =======================
// TEMA CLARO/ESCURO
// =======================
themeToggle?.addEventListener('click', () => {
  const root = document.documentElement;
  const isDark = root.getAttribute('data-theme') === 'dark';
  root.setAttribute('data-theme', isDark ? '' : 'dark');
});

// =======================
// ADICIONAR PEÇA
// =======================
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(form);

  try {
    const res = await fetch(`${API}?action=add_item`, {
      method: 'POST',
      body: formData
    });
    const data = await res.json();

    if (data.success) {
      addMsg.textContent = 'Peça adicionada com sucesso!';
      form.reset();
      fetchItems();
    } else {
      addMsg.textContent = 'Erro: ' + (data.error || 'desconhecido');
    }
  } catch (err) {
    console.error(err);
    addMsg.textContent = 'Erro ao enviar a peça.';
  }
});

// =======================
// CARD DAS PEÇAS (corrigido)
// =======================
function createItemCard(item, isSelector = false) {
  const div = document.createElement('div');
  div.className = isSelector ? 'selector-card' : 'card';
  div.dataset.id = item.id;
  div.dataset.category = item.category;

  const imagePath = item.image_path || 'https://via.placeholder.com/300x300?text=Sem+Foto';
  div.innerHTML = `
    <img src="${imagePath}" class="clothing-img" alt="${escapeHtml(item.name)}" loading="lazy">
    <strong>${escapeHtml(item.name)}</strong>
    <div class="meta">${escapeHtml(item.category)} • ${escapeHtml(item.color || 'N/A')}</div>
  `;

  if (!isSelector) {
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '×';
    deleteBtn.title = 'Excluir peça';
    deleteBtn.onclick = (e) => { e.stopPropagation(); deleteItem(item.id); };
    div.appendChild(deleteBtn);

    const favBtn = document.createElement('button');
    favBtn.className = 'favorite-btn';
    favBtn.title = 'Favoritar';
    favBtn.textContent = item.favorite ? '★' : '☆';
    favBtn.onclick = async (e) => { e.stopPropagation(); await toggleFavorite(item.id); };
    div.appendChild(favBtn);
  }

  return div;
}



function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// =======================
// BUSCA E RENDERIZAÇÃO
// =======================
async function fetchItems() {
  try {
    const res = await fetch(`${API}?action=get_items`);
    const items = await res.json();
    allItems = items;
    renderItems(items);
    renderSelectors(items);
  } catch (e) { console.error(e); }
}

function renderItems(items) {
  itemsGrid.innerHTML = '';
  const filtered = applyFilters(items);
  filtered.forEach(it => itemsGrid.appendChild(createItemCard(it)));
}

function renderSelectors(items) {
  Object.values(selectors).forEach(s => s.innerHTML = '');
  items.forEach(item => {
    const sel = selectors[item.category];
    if (sel) {
      const c = createItemCard(item, true);
      c.onclick = () => selectItem(c, item);
      sel.appendChild(c);
    }
  });
}

// =======================
// FILTROS
// =======================
function applyFilters(items) {
  const q = (searchInput?.value || '').trim().toLowerCase();
  const season = seasonFilter?.value || 'all';
  const favOnly = onlyFavorites?.checked;
  return items.filter(it => {
    if (favOnly && !it.favorite) return false;
    if (season !== 'all' && it.season && it.season !== 'todas' && it.season !== season) return false;
    if (q) {
      const str = [it.name, it.tags, it.color].join(' ').toLowerCase();
      if (!str.includes(q)) return false;
    }
    return true;
  });
}

// =======================
// SELEÇÃO MANUAL
// =======================
function selectItem(card, item) {
  const type = item.category;
  currentLook[type] = item;

  lookDisplay.innerHTML = '';
  Object.values(currentLook).forEach(i => {
    if (i && i.image_path) {
      const img = document.createElement('img');
      img.src = i.image_path;
      img.className = 'look-piece';
      lookDisplay.appendChild(img);
    }
  });

  saveLookBtn.style.display = 'inline-block';
}

// =======================
// SALVAR LOOKS
// =======================
saveLookBtn?.addEventListener('click', () => {
  const name = saveLookName.value || 'Look Salvo';
  saveLook(name, currentLook);
});

function saveLook(name, look) {
  let saved = JSON.parse(localStorage.getItem('savedLooks') || '[]');
  saved.push({ name, look });
  localStorage.setItem('savedLooks', JSON.stringify(saved));
  renderSavedLooks();
}

function renderSavedLooks() {
  savedLooksContainer.innerHTML = '';
  const saved = JSON.parse(localStorage.getItem('savedLooks') || '[]');
  saved.forEach(s => {
    const div = document.createElement('div');
    div.className = 'saved-look-card';
    div.innerHTML = `<strong>${escapeHtml(s.name)}</strong>`;
    ['top','bottom','outer','shoes'].forEach(type => {
      if (s.look[type]) {
        const img = document.createElement('img');
        img.src = s.look[type].image_path;
        img.className = 'saved-look-piece';
        img.alt = s.look[type].name;
        div.appendChild(img);
      }
    });
    savedLooksContainer.appendChild(div);
  });
}

// =======================
// FAVORITAR E DELETAR
// =======================
async function toggleFavorite(id) {
  try {
    const res = await fetch(API, {
      method: 'POST',
      body: new URLSearchParams({ action:'toggle_favorite', id })
    });
    const data = await res.json();
    if (data.success) fetchItems();
  } catch (e) { console.error(e); }
}

async function deleteItem(id) {
  if (!confirm('Deseja realmente excluir esta peça?')) return;
  try {
    const res = await fetch(API, {
      method: 'POST',
      body: new URLSearchParams({ action:'delete_item', id })
    });
    const data = await res.json();
    if (data.success) fetchItems();
  } catch (e) { console.error(e); }
}

// =======================
// GERADOR INTELIGENTE
// =======================
document.getElementById('btnGenerateLookAI')?.addEventListener('click', () => {
  const occasion = document.getElementById('occasion-selector').value;
  if (!occasion) return alert('Escolha uma ocasião');

  fetch(`${API}?action=get_items`)
    .then(res => res.json())
    .then(items => {
      const look = generateSmartLook(items, occasion);
      showLookAI(look);
    });
});

// =======================
// GERAÇÃO COM PONTUAÇÃO
// =======================
function generateSmartLook(items, occasion) {
  const mapping = {
    casual: { top:['camiseta','blusa','baby tee'], bottom:['jeans','short'], outer:['cardigã'], shoes:['tênis','sandália'] },
    trabalho: { top:['camisa','blusa social','camiseta básica','baby tee'], bottom:['alfaiataria','saia','social'], outer:['blazer','casaco'], shoes:['sapato','scarpin','salto alto'] },
    festa: { top:['camiseta','cropped','baby tee'], bottom:['saia','cargo'], outer:['jaqueta'], shoes:['salto','bota','tênis'] },
    academia: { top:['regata','camiseta','esportivo'], bottom:['legging','short'], outer:['moletom'], shoes:['tênis corrida'] }
  };
  const rules = mapping[occasion];
  const look = {};

  ['top', 'bottom', 'shoes'].forEach(type => {
    const words = rules[type];
    let candidates = items.filter(i => i.category === type && words.some(w => i.name.toLowerCase().includes(w)));
    if (candidates.length === 0) candidates = items.filter(i => i.category === type);
    if (candidates.length > 0) look[type] = chooseBestMatch(candidates, occasion);
  });

  const outerCandidates = items.filter(i => i.category === 'outer');
  if (outerCandidates.length > 0) {
    const bestOuter = chooseBestMatch(outerCandidates, occasion);
    if (bestOuter) look.outer = bestOuter;
  }

  return look;
}

function chooseBestMatch(candidates, occasion) {
  if (candidates.length === 1) return candidates[0];
  const scoreItem = (item) => {
    let score = 0;
    const color = item.color?.toLowerCase() || '';
    const name = item.name.toLowerCase();
    if (occasion === 'trabalho' && /social|alfaiat|camisa|blazer/.test(name)) score += 3;
    if (occasion === 'casual' && /jeans|camiseta|tênis/.test(name)) score += 3;
    if (occasion === 'festa' && /brilho|salto|blusa chique/.test(name)) score += 3;
    if (occasion === 'academia' && /dry|legging|tênis/.test(name)) score += 3;
    if (/preto|branco|bege|cinza|jeans/.test(color)) score += 2;
    if (item.favorite) score += 1;
    return score;
  };
  return candidates.sort((a, b) => scoreItem(b) - scoreItem(a))[0];
}

function showLookAI(look) {
  lookDisplay.innerHTML = '';
  ['top','bottom','outer','shoes'].forEach(type => {
    if (look[type] && look[type].image_path) {
      const img = document.createElement('img');
      img.src = look[type].image_path;
      img.className = 'look-piece';
      lookDisplay.appendChild(img);
      currentLook[type] = look[type];
    } else {
      currentLook[type] = null;
    }
  });
  const hasBasicLook = look.top && look.bottom && look.shoes;
  saveLookBtn.style.display = hasBasicLook ? 'inline-block' : 'none';
}

// =======================
// 💡 GERAR LOOK COM IA
// =======================
document.getElementById('btnGenerateLookIA')?.addEventListener('click', async () => {
  const occasion = document.getElementById('occasion-selector')?.value || "casual";
  const station = seasonFilter?.value || "qualquer";
  const filteredItems = applyFilters(allItems);
  if (!filteredItems.length) {
    alert("Nenhuma peça disponível para gerar o look com IA.");
    return;
  }

  const listaDisponivel = filteredItems.map(i => `${i.category}: ${i.name}`).join(", ");
  lookDisplay.innerHTML = `<p style="text-align:center;color:#555;">✨ Gerando look com inteligência artificial...</p>`;

  try {
    const resposta = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "SUA_CHAVE_AQUI"
      },
      body: JSON.stringify({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "Você é um consultor de moda digital que cria looks estilosos e coerentes."
          },
          {
            role: "user",
            content: `
              Gere uma sugestão de look para a ocasião: "${occasion}".
              Estação: "${station}".
              Use sempre uma parte superior, uma inferior e um sapato.
              Opcionalmente adicione uma terceira peça.
              As peças disponíveis são: ${listaDisponivel}.
              Responda em JSON no formato:
              {
                "superior": "nome da peça",
                "inferior": "nome da peça",
                "sapato": "nome da peça",
                "terceira_peca": "nome da peça ou null"
              }
            `
          }
        ],
        temperature: 0.8
      })
    });

    const data = await resposta.json();
    const textoIA = data.choices?.[0]?.message?.content || "";
    let lookIA;
    try { lookIA = JSON.parse(textoIA); } 
    catch { alert("Erro ao interpretar o retorno da IA."); return; }

    const findItem = (name) => filteredItems.find(i => i.name.toLowerCase().includes(name.toLowerCase()));
    const look = {
      top: findItem(lookIA.superior),
      bottom: findItem(lookIA.inferior),
      shoes: findItem(lookIA.sapato),
      outer: lookIA.terceira_peca ? findItem(lookIA.terceira_peca) : null
    };

    lookDisplay.innerHTML = '';
    Object.values(look).forEach(i => {
      if (i && i.image_path) {
        const img = document.createElement("img");
        img.src = i.image_path;
        img.className = "look-piece";
        lookDisplay.appendChild(img);
      }
    });
    currentLook = look;
    saveLookBtn.style.display = 'inline-block';
    const msg = document.createElement("p");
    msg.textContent = `🤖 Look gerado com IA para "${occasion}" (${station})`;
    msg.style.textAlign = "center";
    msg.style.color = "var(--primary-dark)";
    msg.style.fontWeight = "600";
    msg.style.marginTop = "10px";
    lookDisplay.appendChild(msg);

  } catch (error) {
    console.error("Erro ao gerar look com IA:", error);
    alert("Houve um erro ao se comunicar com a IA.");
  }
});

// =======================
// INICIALIZAÇÃO
// =======================
fetchItems();
renderSavedLooks();
