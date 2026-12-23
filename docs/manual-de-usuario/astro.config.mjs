// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';

import remarkHeadingId from './remark-heading-id.mjs';
import { BASE, EDIT_BRANCH, REPO_URL, SITE } from './site.config.mjs';

export default defineConfig({
  site: SITE,
  base: BASE,
  markdown: { remarkPlugins: [remarkHeadingId] },
  integrations: [
    starlight({
      title: 'Nuvora',
      description: 'Manual de usuario de Nuvora, el gestor de gastos, ingresos y ahorro a partir de tus tickets y facturas.',
      logo: { src: './src/assets/logo.svg', alt: 'Nuvora', replacesTitle: false },
      favicon: '/favicon.svg',
      defaultLocale: 'root',
      locales: { root: { label: 'Español', lang: 'es' } },
      social: [{ icon: 'github', label: 'GitHub', href: REPO_URL }],
      editLink: { baseUrl: `${REPO_URL}/edit/${EDIT_BRANCH}/docs/manual-de-usuario/` },
      customCss: ['./src/styles/theme.css'],
      // Necesita el historial completo: el despliegue hace checkout con fetch-depth 0.
      lastUpdated: true,
      // Falla el build ante un enlace interno o un ancla rotos. Los enlaces a
      // localhost son a propósito: es donde corre Nuvora al instalarla.
      plugins: [starlightLinksValidator({ errorOnLocalLinks: false })],
      // Un grupo por sección del menú de Nuvora, con una página por pestaña en el
      // mismo orden que en la app (`sidebar.order` de cada página).
      sidebar: [
        { slug: 'index' },
        { label: 'Empieza aquí', items: ['cuenta', 'subir'] },
        { label: 'Inicio y búsqueda', items: ['inicio', 'buscar-y-preguntar'] },
        { label: 'Dinero', items: [{ autogenerate: { directory: 'dinero' } }] },
        { label: 'Planificar', items: [{ autogenerate: { directory: 'planificar' } }] },
        { label: 'Ahorrar', items: [{ autogenerate: { directory: 'ahorrar' } }] },
        { label: 'Papeles', items: [{ autogenerate: { directory: 'papeles' } }] },
        { label: 'Ayuda', items: ['preguntas-frecuentes'] },
      ],
    }),
  ],
});
