# vinted-auto

Asistente local para preparar fotografías, fichas de producto y borradores antes de completar Vinted desde una extensión de Firefox. Publicar productos y enviar mensajes permanecen siempre bajo confirmación humana.

## Estado del proyecto

El proyecto se encuentra en fase de planificación y diseño.

- Plan del producto: [`plan.md`](plan.md)
- Fases de desarrollo: [`docs/development-phases.md`](docs/development-phases.md)
- Diseños iniciales: [`design/vinted-extension/`](design/vinted-extension/)

## Principios de seguridad

- No se automatiza el login de Vinted.
- La extensión utilizará la sesión normal que el usuario ya abrió en Firefox.
- No se leen ni exportan cookies, contraseñas o tokens.
- Las fotografías de trabajo y el estado autenticado quedan fuera de Git.
- La extensión no pulsa `Publicar`, `Enviar` ni `Aceptar oferta`.
- Un campo ambiguo se deja pendiente para revisión manual.

## Diseños de la extensión

Hay tres direcciones para comparar:

1. `01-guided-side-panel.html`: flujo guiado y explicativo.
2. `02-compact-command-popup.html`: popup rápido para vendedores frecuentes.
3. `03-review-workbench.html`: espacio amplio de revisión y mapeo de campos.

El canvas de diseño permite revisar las alternativas antes de elegir cuál implementar.

## Verificación local

```bash
npm install
npm test
```

Playwright se mantiene únicamente como herramienta de desarrollo para comprobaciones visuales locales. No debe utilizarse para iniciar sesión, evadir controles antibot ni operar una cuenta de Vinted.
