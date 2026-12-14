async function openPage(path) {
  await browser.tabs.create({ url: browser.runtime.getURL(path) });
  window.close();
}

document.querySelector('#open-workbench').addEventListener('click', () => openPage('workbench/index.html'));
document.querySelector('#open-messages').addEventListener('click', () => openPage('messages/index.html'));
