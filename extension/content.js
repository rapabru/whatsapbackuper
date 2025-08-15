function parsePrePlainText(pre) {
  const match = pre.match(/\[(\d{2}:\d{2}),\s(\d{1,2}\/\d{1,2}\/\d{2})\]\s([^:]+):\s/);
  if (!match) return null;
  const time = match[1];
  const dateStr = match[2];
  const author = match[3];
  const [day, month, year] = dateStr.split('/').map(Number);
  const date = new Date(2000 + year, month - 1, day);
  return { date, dateStr, time, author };
}

async function scrollUntil(cutoff, container) {
  let lastHeight = -1;
  while (true) {
    const firstMsg = container.querySelector('[data-pre-plain-text]');
    if (firstMsg) {
      const info = parsePrePlainText(firstMsg.getAttribute('data-pre-plain-text'));
      if (info && info.date <= cutoff) break;
    }
    container.scrollTop = 0;
    await new Promise(r => setTimeout(r, 800));
    if (container.scrollHeight === lastHeight) break;
    lastHeight = container.scrollHeight;
  }
}

async function collectMessages(days, includeImages) {
  const cutoff = new Date();
  cutoff.setHours(0,0,0,0);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  const container = document.querySelector('div[role="region"]');
  if (!container) return [];
  await scrollUntil(cutoff, container);
  const nodes = container.querySelectorAll('[data-pre-plain-text]');
  const result = [];
  nodes.forEach(node => {
    const info = parsePrePlainText(node.getAttribute('data-pre-plain-text'));
    if (!info) return;
    if (info.date < cutoff) return;
    let text = node.querySelector('span.selectable-text')?.innerText || '';
    let image = null;
    if (includeImages) {
      const img = node.querySelector('img');
      if (img && img.src) image = img.src;
    }
    result.push({ ...info, text, image });
  });
  return result;
}

function buildText(messages, includeMeta) {
  return messages.map(m => {
    let line = '';
    if (includeMeta) line += `[${m.dateStr} ${m.time}] ${m.author}: `;
    line += m.text;
    if (m.image) line += ` [Imagen: ${m.image}]`;
    return line;
  }).join('\n');
}

function downloadText(text, filename) {
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadPDF(text) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const lines = doc.splitTextToSize(text, 180);
  doc.text(lines, 10, 10);
  doc.save('chat.pdf');
}

chrome.runtime.onMessage.addListener(async (req) => {
  const messages = await collectMessages(req.days, req.includeImages);
  const text = buildText(messages, req.includeMeta);
  if (req.format === 'clipboard') {
    navigator.clipboard.writeText(text);
  } else if (req.format === 'txt') {
    downloadText(text, 'chat.txt');
  } else if (req.format === 'pdf') {
    downloadPDF(text);
  }
});
