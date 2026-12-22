// Dónde se publica el manual y dónde está su código.
//
// Es el ÚNICO fichero que hay que tocar si el manual cambia de sitio (por ejemplo,
// a un dominio propio). GitHub Pages sirve un proyecto bajo `/<repositorio>/`; un
// dominio propio servido en su raíz usa '/'. Los enlaces internos de las páginas
// llevan la base (`/nuvora/...`): tras cambiarla, `npm run build` falla y lista
// cada enlace que falta actualizar (starlight-links-validator).

/** Origen del manual publicado, sin barra final. */
export const SITE = 'https://lean-improvements.github.io';

/** Ruta bajo la que se sirve: el nombre del repositorio en GitHub Pages. */
export const BASE = '/nuvora';

/** Repositorio del enlace «GitHub» y de «Editar esta página». */
export const REPO_URL = 'https://github.com/Lean-Improvements/nuvora';

/** Rama que abre «Editar esta página»: los pull requests van a `dev`. */
export const EDIT_BRANCH = 'dev';
