(() => {
  'use strict';

  const normalize = (text) => text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/\s+/g, ' ')
    .trim();

  const isVisible = (element) => {
    const style = window.getComputedStyle(element);
    return style.display !== 'none'
      && style.visibility !== 'hidden'
      && element.getClientRects().length > 0;
  };

  const visibleLabels = [...document.querySelectorAll('h1, h2, h3, label, legend, [role="heading"]')]
    .filter(isVisible)
    .map((element) => element.innerText.trim())
    .filter(Boolean);
  const normalizedLabels = visibleLabels.map(normalize);
  const pageText = normalize(document.body.innerText);

  if (!normalizedLabels.includes('subir articulo') || !pageText.includes('subir articulo')) return;

  const fieldGroups = [
    {
      name: 'Fotos',
      fields: ['Fotos'],
    },
    {
      name: 'Información sobre el artículo',
      fields: ['Título', 'Descripción (opcional)'],
    },
    {
      name: 'Detalles del artículo',
      fields: ['Categoría', 'Marca', 'Talla', 'Medidas', 'Estado', 'Color', 'Material'],
    },
    {
      name: 'Precio',
      fields: ['Precio'],
    },
    {
      name: 'Envío',
      fields: ['Envío', 'Selecciona el tamaño del paquete', 'Pequeño', 'Mediano', 'Grande', 'Grande y pesado'],
    },
  ];

  const observedGroups = fieldGroups
    .map(({ name, fields }) => ({
      name,
      fields: fields.filter((field) => normalizedLabels.some((label) =>
        label === normalize(field) || label.startsWith(`${normalize(field)} `))),
    }))
    .filter(({ fields }) => fields.length > 0);

  const panel = document.createElement('div');
  panel.setAttribute('data-vinted-auto-readonly-panel', '');
  const shadow = panel.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; position: fixed; top: 1rem; right: 1rem; z-index: 2147483647; }
    section { box-sizing: border-box; width: min(22rem, calc(100vw - 2rem)); max-height: min(70vh, 34rem); overflow: auto; padding: 1rem; border: 1px solid #6b7280; border-radius: .6rem; background: #fff; color: #17202a; box-shadow: 0 .25rem 1rem #0003; font: 14px/1.45 system-ui, sans-serif; }
    h2 { margin: 0 0 .4rem; font-size: 1rem; }
    p { margin: 0 0 .75rem; }
    ul { margin: .25rem 0 .65rem; padding-left: 1.25rem; }
    button { padding: .4rem .65rem; border: 1px solid #4b5563; border-radius: .3rem; background: #f3f4f6; color: inherit; font: inherit; cursor: pointer; }
    button:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
  `;
  const section = document.createElement('section');
  section.setAttribute('role', 'status');
  section.setAttribute('aria-live', 'polite');
  const heading = document.createElement('h2');
  heading.textContent = 'Vinted Auto: formulario detectado';
  const notice = document.createElement('p');
  notice.textContent = 'Detección local de texto visible. No lee ni cambia los campos.';
  const groupList = document.createElement('ul');

  for (const group of observedGroups) {
    const item = document.createElement('li');
    item.textContent = `${group.name}: ${group.fields.join(', ')}`;
    groupList.append(item);
  }
  if (observedGroups.length === 0) {
    const item = document.createElement('li');
    item.textContent = 'Se detectó el título, pero no se identificaron campos visibles.';
    groupList.append(item);
  }

  const complete = document.createElement('button');
  complete.type = 'button';
  complete.textContent = 'Completar campos seguros';
  complete.setAttribute('aria-label', 'Completar campos seguros con el último borrador local');
  complete.addEventListener('click', async () => {
    complete.disabled = true;
    complete.textContent = 'Preparando…';
    try {
      const draft = await browser.runtime.sendMessage({ type: 'get-latest-draft' });
      if (!draft || draft.error) throw new Error(draft?.error ?? 'No hay un borrador local disponible.');
      const controls = globalThis.VintedAutoSafeFieldFiller.discoverLabeledControls(document);
      const result = globalThis.VintedAutoSafeFieldFiller.fillSafeFields(controls, draft);
      notice.textContent = `${result.filled.length} campos completados. Elegí la categoría en Vinted y pulsá otra vez para completar los campos que aparezcan después.`;
      complete.textContent = 'Completar campos disponibles otra vez';
      complete.disabled = false;
      complete.dataset.result = JSON.stringify(result);
    } catch (error) {
      notice.textContent = `No se completaron campos: ${error.message}`;
      complete.textContent = 'Reintentar campos seguros';
      complete.disabled = false;
    }
  });

  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = 'Ocultar panel';
  dismiss.setAttribute('aria-label', 'Ocultar panel de Vinted Auto');
  dismiss.addEventListener('click', () => panel.remove(), { once: true });

  section.append(heading, notice, groupList, complete, dismiss);
  shadow.append(style, section);
  document.body.append(panel);
})();
