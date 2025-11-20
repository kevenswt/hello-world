const svg = document.getElementById('mindmap');
const titleInput = document.getElementById('node-title');
const tagsInput = document.getElementById('node-tags');
const iconInput = document.getElementById('node-icon');
const linkInput = document.getElementById('node-link');
const imageInput = document.getElementById('node-image');
const notesInput = document.getElementById('node-notes');
const paletteInput = document.getElementById('palette');
const fontSizeSelect = document.getElementById('font-size');
const searchInput = document.getElementById('search');
const importArea = document.getElementById('import-area');
const exportPassword = document.getElementById('export-password');

let state = {
  nodes: [createNode('root', null, 'Central Idea')],
  collapsed: {},
  attachments: {},
  theme: 'dark',
  layout: 'hierarchy',
  palette: '#4f46e5',
  fontSize: 16,
  history: [],
  historyIndex: -1,
  viewport: { x: 0, y: 0, scale: 1 },
};

let selectedId = 'root';
let draggingNode = null;
let panning = false;
let lastPointer = { x: 0, y: 0 };

function createNode(id, parent, label) {
  return {
    id,
    parent,
    label,
    tags: ['idea'],
    icon: '💡',
    link: '',
    image: '',
    notes: '',
    color: paletteInput.value,
    x: Math.random() * 200 - 100,
    y: Math.random() * 200 - 100,
  };
}

function saveHistory() {
  state.history = state.history.slice(0, state.historyIndex + 1);
  state.history.push(JSON.stringify({ ...state, history: [], historyIndex: -1 }));
  state.historyIndex = state.history.length - 1;
}

function restoreFromHistory(direction) {
  const idx = state.historyIndex + direction;
  if (idx < 0 || idx >= state.history.length) return;
  const parsed = JSON.parse(state.history[idx]);
  parsed.history = state.history;
  parsed.historyIndex = idx;
  state = parsed;
  selectedId = state.nodes[0]?.id;
  syncForm();
  render();
  autosave();
}

function autosave() {
  localStorage.setItem('mindmap-state', JSON.stringify(state));
}

function loadSaved() {
  const raw = localStorage.getItem('mindmap-state');
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    state = { ...state, ...parsed };
    selectedId = state.nodes[0]?.id || 'root';
  } catch (err) {
    console.error('Failed to load save', err);
  }
}

function addNode(parentId) {
  const id = crypto.randomUUID();
  const node = createNode(id, parentId, 'New node');
  state.nodes.push(node);
  selectedId = id;
  saveHistory();
  render();
  syncForm();
  autosave();
}

function deleteNode(id) {
  if (!id || state.nodes.length === 1) return;
  const toDelete = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const n of state.nodes) {
      if (toDelete.has(n.parent)) {
        toDelete.add(n.id);
        changed = true;
      }
    }
  }
  state.nodes = state.nodes.filter((n) => !toDelete.has(n.id));
  selectedId = state.nodes[0]?.id;
  saveHistory();
  render();
  syncForm();
  autosave();
}

function updateSelected(updates) {
  const node = state.nodes.find((n) => n.id === selectedId);
  if (!node) return;
  Object.assign(node, updates);
  saveHistory();
  render();
  autosave();
}

function toggleCollapse(id) {
  state.collapsed[id] = !state.collapsed[id];
  saveHistory();
  render();
  autosave();
}

function layoutTree() {
  if (state.layout !== 'hierarchy') return;
  const roots = state.nodes.filter((n) => !n.parent);
  const levelMap = new Map();
  const children = new Map();
  for (const n of state.nodes) {
    children.set(n.id, state.nodes.filter((c) => c.parent === n.id));
  }
  const depthFirst = (node, depth, offset) => {
    const kids = children.get(node.id) || [];
    if (!levelMap.has(depth)) levelMap.set(depth, 0);
    const x = levelMap.get(depth) * 220 + offset;
    const y = depth * 160;
    node.x = x;
    node.y = y;
    levelMap.set(depth, levelMap.get(depth) + 1);
    let childOffset = offset;
    for (const kid of kids) {
      depthFirst(kid, depth + 1, childOffset);
      childOffset += 40;
    }
  };
  let offset = 0;
  for (const root of roots) {
    depthFirst(root, 0, offset);
    offset += 180;
  }
}

function render() {
  svg.innerHTML = '';
  layoutTree();
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
  marker.setAttribute('id', 'arrow');
  marker.setAttribute('viewBox', '0 0 10 10');
  marker.setAttribute('refX', '10');
  marker.setAttribute('refY', '5');
  marker.setAttribute('markerWidth', '8');
  marker.setAttribute('markerHeight', '8');
  marker.setAttribute('orient', 'auto-start-reverse');
  const markerPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  markerPath.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
  markerPath.setAttribute('class', 'marker');
  marker.appendChild(markerPath);
  defs.appendChild(marker);
  svg.appendChild(defs);

  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('transform', `translate(${state.viewport.x},${state.viewport.y}) scale(${state.viewport.scale})`);
  svg.appendChild(g);

  const nodesById = new Map(state.nodes.map((n) => [n.id, n]));

  for (const node of state.nodes) {
    if (!node.parent) continue;
    if (state.collapsed[node.parent]) continue;
    const parent = nodesById.get(node.parent);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const dx = (parent.x + node.x) / 2;
    const d = `M ${parent.x} ${parent.y} C ${dx} ${parent.y}, ${dx} ${node.y}, ${node.x} ${node.y}`;
    path.setAttribute('d', d);
    path.setAttribute('class', 'edge');
    path.setAttribute('marker-end', 'url(#arrow)');
    g.appendChild(path);
  }

  for (const node of state.nodes) {
    if (node.parent && state.collapsed[node.parent]) continue;
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('transform', `translate(${node.x} ${node.y})`);
    group.dataset.id = node.id;
    group.classList.add('node');
    if (node.id === selectedId) group.classList.add('selected');

    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('width', '200');
    rect.setAttribute('height', '88');
    rect.setAttribute('rx', '12');
    rect.setAttribute('fill', 'var(--node-bg)');
    rect.setAttribute('stroke', node.color || state.palette);
    rect.setAttribute('stroke-width', '1.4');
    group.appendChild(rect);

    const iconText = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    iconText.setAttribute('x', '12');
    iconText.setAttribute('y', '22');
    iconText.setAttribute('font-size', '16');
    iconText.textContent = node.icon || '•';
    group.appendChild(iconText);

    const title = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    title.setAttribute('x', '36');
    title.setAttribute('y', '22');
    title.setAttribute('font-size', state.fontSize);
    title.setAttribute('font-weight', '700');
    title.textContent = node.label;
    group.appendChild(title);

    const tagLine = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    tagLine.setAttribute('x', '12');
    tagLine.setAttribute('y', '44');
    tagLine.setAttribute('class', 'tag');
    tagLine.textContent = (node.tags || []).join(', ');
    group.appendChild(tagLine);

    const linkLine = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    linkLine.setAttribute('x', '12');
    linkLine.setAttribute('y', '62');
    linkLine.setAttribute('class', 'badge');
    linkLine.textContent = node.link ? '🔗 ' + node.link : '';
    group.appendChild(linkLine);

    if (node.image) {
      const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      img.setAttribute('href', node.image);
      img.setAttribute('x', '144');
      img.setAttribute('y', '8');
      img.setAttribute('width', '48');
      img.setAttribute('height', '48');
      img.setAttribute('class', 'image-thumb');
      group.appendChild(img);
    }

    const notesLine = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    notesLine.setAttribute('x', '12');
    notesLine.setAttribute('y', '78');
    notesLine.setAttribute('class', 'badge');
    notesLine.textContent = node.notes ? node.notes.slice(0, 40) + (node.notes.length > 40 ? '…' : '') : '';
    group.appendChild(notesLine);

    group.addEventListener('mousedown', (e) => startDrag(e, node.id));
    group.addEventListener('click', (e) => {
      e.stopPropagation();
      selectedId = node.id;
      syncForm();
      render();
    });

    g.appendChild(group);
  }
}

function startDrag(event, id) {
  if (state.layout === 'hierarchy') return;
  draggingNode = id;
  lastPointer = { x: event.clientX, y: event.clientY };
  window.addEventListener('mousemove', dragMove);
  window.addEventListener('mouseup', endDrag);
}

function dragMove(event) {
  if (!draggingNode) return;
  const node = state.nodes.find((n) => n.id === draggingNode);
  const dx = (event.clientX - lastPointer.x) / state.viewport.scale;
  const dy = (event.clientY - lastPointer.y) / state.viewport.scale;
  node.x += dx;
  node.y += dy;
  lastPointer = { x: event.clientX, y: event.clientY };
  render();
}

function endDrag() {
  if (draggingNode) saveHistory();
  draggingNode = null;
  autosave();
  window.removeEventListener('mousemove', dragMove);
  window.removeEventListener('mouseup', endDrag);
}

function syncForm() {
  const node = state.nodes.find((n) => n.id === selectedId);
  if (!node) return;
  titleInput.value = node.label || '';
  tagsInput.value = (node.tags || []).join(', ');
  iconInput.value = node.icon || '';
  linkInput.value = node.link || '';
  imageInput.value = node.image || '';
  notesInput.value = node.notes || '';
  paletteInput.value = node.color || state.palette;
  fontSizeSelect.value = state.fontSize;
  searchInput.value = '';
}

function bindControls() {
  titleInput.addEventListener('input', (e) => updateSelected({ label: e.target.value }));
  tagsInput.addEventListener('input', (e) => updateSelected({ tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) }));
  iconInput.addEventListener('input', (e) => updateSelected({ icon: e.target.value }));
  linkInput.addEventListener('input', (e) => updateSelected({ link: e.target.value }));
  imageInput.addEventListener('input', (e) => updateSelected({ image: e.target.value }));
  notesInput.addEventListener('input', (e) => updateSelected({ notes: e.target.value }));
  paletteInput.addEventListener('input', (e) => { state.palette = e.target.value; render(); autosave(); });
  fontSizeSelect.addEventListener('change', (e) => { state.fontSize = Number(e.target.value); render(); autosave(); });

  document.getElementById('add-child').addEventListener('click', () => addNode(selectedId));
  document.getElementById('add-sibling').addEventListener('click', () => {
    const parent = state.nodes.find((n) => n.id === selectedId)?.parent || null;
    addNode(parent);
  });
  document.getElementById('delete-node').addEventListener('click', () => deleteNode(selectedId));
  document.getElementById('collapse-node').addEventListener('click', () => toggleCollapse(selectedId));
  document.getElementById('new-root').addEventListener('click', () => {
    state.nodes = [createNode('root', null, 'Central Idea')];
    state.collapsed = {};
    selectedId = 'root';
    saveHistory();
    render();
    syncForm();
    autosave();
  });

  document.getElementById('hierarchy-mode').addEventListener('click', () => { state.layout = 'hierarchy'; saveHistory(); render(); autosave(); });
  document.getElementById('free-mode').addEventListener('click', () => { state.layout = 'free'; saveHistory(); autosave(); });

  document.getElementById('theme-toggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('light', state.theme === 'light');
    autosave();
  });

  document.getElementById('restore-last').addEventListener('click', () => restoreFromHistory(-1));

  document.getElementById('import-btn').addEventListener('click', () => importData(importArea.value));

  document.querySelectorAll('[data-export]').forEach((btn) => btn.addEventListener('click', () => handleExport(btn.dataset.export)));

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase();
    const match = state.nodes.find((n) => (n.label || '').toLowerCase().includes(query));
    if (match) {
      selectedId = match.id;
      render();
    }
  });

  document.getElementById('file-attachment').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    state.attachments[selectedId] = file.name;
    saveHistory();
    autosave();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      addNode(selectedId);
    } else if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      const parent = state.nodes.find((n) => n.id === selectedId)?.parent || null;
      addNode(parent);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      restoreFromHistory(e.shiftKey ? 1 : -1);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      searchInput.focus();
    }
  });

  svg.addEventListener('click', () => {
    selectedId = state.nodes[0]?.id;
    syncForm();
    render();
  });

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    state.viewport.scale = Math.max(0.2, Math.min(2.5, state.viewport.scale + delta));
    render();
  });

  svg.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !svg.spaceKey) return;
    panning = true;
    lastPointer = { x: e.clientX, y: e.clientY };
    window.addEventListener('mousemove', panMove);
    window.addEventListener('mouseup', stopPan);
  });
  window.addEventListener('keydown', (e) => { if (e.code === 'Space') svg.spaceKey = true; });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') svg.spaceKey = false; });
}

function panMove(e) {
  if (!panning) return;
  state.viewport.x += e.clientX - lastPointer.x;
  state.viewport.y += e.clientY - lastPointer.y;
  lastPointer = { x: e.clientX, y: e.clientY };
  render();
}

function stopPan() {
  panning = false;
  window.removeEventListener('mousemove', panMove);
  window.removeEventListener('mouseup', stopPan);
}

async function handleExport(type) {
  const password = exportPassword.value || null;
  let content = '';
  if (type === 'json') content = JSON.stringify(state.nodes, null, 2);
  if (type === 'markdown') content = toMarkdown();
  if (type === 'opml') content = toOpml();
  if (type === 'freemind') content = toFreeMind();
  if (['json', 'markdown', 'opml', 'freemind'].includes(type)) {
    const data = password ? await encrypt(content, password) : content;
    download(`${type}.${password ? 'enc' : type === 'freemind' ? 'mm' : type === 'markdown' ? 'md' : 'txt'}`, data);
    return;
  }
  if (type === 'svg') exportSvg();
  if (type === 'png') exportPng();
  if (type === 'pdf') exportPdf();
}

function toMarkdown() {
  const lines = [];
  const children = (id) => state.nodes.filter((n) => n.parent === id);
  const walk = (id, depth) => {
    const node = state.nodes.find((n) => n.id === id);
    if (!node) return;
    lines.push(`${'  '.repeat(depth)}- ${node.icon || ''} ${node.label}`.trim());
    for (const child of children(id)) walk(child.id, depth + 1);
  };
  state.nodes.filter((n) => !n.parent).forEach((r) => walk(r.id, 0));
  return lines.join('\n');
}

function toOpml() {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<opml version="2.0">', '<body>'];
  const children = (id) => state.nodes.filter((n) => n.parent === id);
  const walk = (id, depth) => {
    const node = state.nodes.find((n) => n.id === id);
    const indent = '  '.repeat(depth + 1);
    lines.push(`${indent}<outline text="${escapeXml(node.label)}">`);
    for (const child of children(id)) walk(child.id, depth + 1);
    lines.push(`${indent}</outline>`);
  };
  state.nodes.filter((n) => !n.parent).forEach((r) => walk(r.id, 0));
  lines.push('</body>', '</opml>');
  return lines.join('\n');
}

function toFreeMind() {
  const lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<map version="1.0.1">'];
  const children = (id) => state.nodes.filter((n) => n.parent === id);
  const walk = (id, depth) => {
    const node = state.nodes.find((n) => n.id === id);
    const indent = '  '.repeat(depth + 1);
    lines.push(`${indent}<node TEXT="${escapeXml(node.label)}" ID="${node.id}">`);
    for (const child of children(id)) walk(child.id, depth + 1);
    lines.push(`${indent}</node>`);
  };
  state.nodes.filter((n) => !n.parent).forEach((r) => walk(r.id, 0));
  lines.push('</map>');
  return lines.join('\n');
}

function escapeXml(str = '') {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

async function encrypt(text, password) {
  const enc = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: iv, iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text));
  const combined = new Uint8Array(iv.byteLength + cipher.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(cipher), iv.byteLength);
  return btoa(String.fromCharCode(...combined));
}

async function decrypt(text, password) {
  const data = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const iv = data.slice(0, 12);
  const cipher = data.slice(12);
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'PBKDF2' }, false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: iv, iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}

function download(name, content) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function exportSvg() {
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const data = new XMLSerializer().serializeToString(clone);
  download('mindmap.svg', data);
}

function exportPng() {
  const clone = svg.cloneNode(true);
  const data = new XMLSerializer().serializeToString(clone);
  const img = new Image();
  const svgBlob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = svg.clientWidth * 2;
    canvas.height = svg.clientHeight * 2;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--bg');
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      const outUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = outUrl;
      a.download = 'mindmap.png';
      a.click();
      URL.revokeObjectURL(outUrl);
      URL.revokeObjectURL(url);
    }, 'image/png', 0.95);
  };
  img.src = url;
}

function exportPdf() {
  // Use browser print-to-PDF for high-resolution output
  const win = window.open('', '_blank');
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const data = new XMLSerializer().serializeToString(clone);
  win.document.write(`<html><body>${data}</body></html>`);
  win.document.close();
  win.focus();
  win.print();
}

async function importData(raw) {
  if (!raw) return;
  raw = raw.trim();
  try {
    if (raw.startsWith('{') || raw.startsWith('[')) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) state.nodes = parsed;
    } else if (raw.startsWith('<')) {
      const doc = new DOMParser().parseFromString(raw, 'text/xml');
      if (doc.querySelector('map')) state.nodes = parseFreeMind(doc);
      else if (doc.querySelector('opml')) state.nodes = parseOpml(doc);
    } else {
      const password = prompt('Encrypted export detected. Enter password to decrypt.');
      if (password) {
        const plain = await decrypt(raw, password);
        return importData(plain);
      }
    }
    saveHistory();
    selectedId = state.nodes[0]?.id;
    render();
    syncForm();
    autosave();
  } catch (err) {
    alert('Import failed: ' + err.message);
  }
}

function parseFreeMind(doc) {
  const result = [];
  const walk = (el, parent = null) => {
    if (el.nodeName !== 'node') return;
    const id = el.getAttribute('ID') || crypto.randomUUID();
    const node = createNode(id, parent, el.getAttribute('TEXT') || '');
    result.push(node);
    el.childNodes.forEach((child) => walk(child, id));
  };
  doc.querySelectorAll('map > node').forEach((n) => walk(n, null));
  return result.length ? result : state.nodes;
}

function parseOpml(doc) {
  const result = [];
  const walk = (el, parent = null) => {
    if (el.nodeName !== 'outline') return;
    const id = crypto.randomUUID();
    const node = createNode(id, parent, el.getAttribute('text') || '');
    result.push(node);
    el.childNodes.forEach((child) => walk(child, id));
  };
  doc.querySelectorAll('opml body > outline').forEach((el) => walk(el, null));
  return result.length ? result : state.nodes;
}

function init() {
  loadSaved();
  bindControls();
  syncForm();
  render();
  saveHistory();
  document.body.classList.toggle('light', state.theme === 'light');
}

init();
