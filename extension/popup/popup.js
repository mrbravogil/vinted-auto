document.querySelector('#open-workbench').addEventListener('click', async () => {
  const workbenchUrl = browser.runtime.getURL('workbench/index.html');
  await browser.tabs.create({ url: workbenchUrl });
  window.close();
});
