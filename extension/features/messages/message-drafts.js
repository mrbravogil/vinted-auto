export const MESSAGE_INTENTS = Object.freeze([
  { key: 'availability', label: 'Disponibilidad' },
  { key: 'measurements', label: 'Medidas' },
  { key: 'condition', label: 'Estado y defectos' },
  { key: 'price', label: 'Precio u oferta' },
  { key: 'shipping', label: 'Fecha de envío' },
  { key: 'thanks', label: 'Agradecimiento' },
]);

const clean = (value) => String(value ?? '').trim();
const greeting = (buyerName) => clean(buyerName) ? `Hola, ${clean(buyerName)}.` : '¡Hola!';

function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return '';
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
    .format(number)
    .replace(/[\u00a0\u202f]/g, ' ');
}

function build(intent, data, missing) {
  const hello = greeting(data.buyerName);
  const product = clean(data.productTitle);
  switch (intent) {
    case 'availability':
      return `${hello} Sí, ${product ? `${product} sigue disponible` : 'el artículo sigue disponible'}. Si necesitás algún dato más, decime.`;
    case 'measurements': {
      if (!data.widthCm) missing.push('widthCm');
      if (!data.lengthCm) missing.push('lengthCm');
      const measurements = [
        data.widthCm ? `${data.widthCm} cm de ancho` : '',
        data.lengthCm ? `${data.lengthCm} cm de largo` : '',
      ].filter(Boolean).join(' y ');
      return `${hello} ${measurements ? `Las medidas son ${measurements}.` : 'Todavía tengo que confirmar las medidas.'} Si necesitás otra medida, decime.`;
    }
    case 'condition': {
      if (!clean(data.condition)) missing.push('condition');
      const condition = clean(data.condition) ? `Está en ${clean(data.condition).toLocaleLowerCase('es-ES')}.` : 'Todavía tengo que confirmar el estado exacto.';
      const defects = clean(data.defects) ? ` Detalles declarados: ${clean(data.defects)}.` : '';
      return `${hello} ${condition}${defects}`;
    }
    case 'price': {
      const shownPrice = money(data.offerPrice ?? data.price);
      if (!shownPrice) missing.push('price');
      return `${hello} ${shownPrice ? `Puedo dejarlo en ${shownPrice}.` : 'Todavía tengo que confirmar el precio.'} Si te encaja, podés enviarme la oferta desde Vinted.`;
    }
    case 'shipping':
      if (!clean(data.shippingDate)) missing.push('shippingDate');
      return `${hello} ${clean(data.shippingDate) ? `Puedo preparar el envío ${clean(data.shippingDate)}.` : 'Todavía tengo que confirmar cuándo podré preparar el envío.'}`;
    case 'thanks':
      return `${hello} Gracias por tu compra. Voy a preparar el paquete con cuidado y te avisaré desde Vinted cuando esté enviado.`;
    default:
      throw new Error(`Unknown message intent: ${intent}`);
  }
}

export function createMessageDraft(intent, data = {}) {
  if (!MESSAGE_INTENTS.some(({ key }) => key === intent)) throw new Error(`Unknown message intent: ${intent}`);
  const missingFields = [];
  return {
    intent,
    text: build(intent, data, missingFields).replace(/\s+/g, ' ').trim(),
    ready: missingFields.length === 0,
    missingFields,
    action: 'draft-only',
  };
}
