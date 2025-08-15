async function exportChat() {
  const days = parseInt(document.getElementById('days').value, 10);
  const includeMeta = document.getElementById('includeMeta').checked;
  const includeImages = document.getElementById('includeImages').checked;
  const format = document.getElementById('format').value;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['lib/jspdf.umd.min.js', 'content.js']
  }, () => {
    chrome.tabs.sendMessage(tab.id, { days, includeMeta, includeImages, format });
  });
}

document.getElementById('export').addEventListener('click', exportChat);
