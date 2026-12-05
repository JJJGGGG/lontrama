// Sample copy of the dev-only showcase. It lives here, not in src/i18n, so it never ships: only the
// development variant bundles it, and labels only a variant shows are not translated.
export const sample = {
  open: 'Ver componentes',
  title: 'Componentes',
  body: 'Texto de ejemplo',
  button: 'Botón',
  loading: 'Cargando ideas',
  field: { label: 'Título', helper: 'Un nombre corto', error: 'Falta el título', notes: 'Notas' },
  banner: { danger: 'No se pudo guardar', warning: 'Falta la fecha', success: 'Guardado', retry: 'Reintentar' },
  empty: { title: 'Sin ideas todavía', description: 'Guarda la primera.' },
  error: { title: 'No se pudo cargar', description: 'Revisa tu conexión.' },
  dialog: { open: 'Abrir diálogo', title: '¿Borrar la idea?', message: 'No se puede deshacer.', confirm: 'Borrar', cancel: 'Cancelar' },
  row: { title: 'Cena en casa', subtitle: 'Viernes por la noche' },
  config: { title: 'Configuración incorrecta', hint: 'Revisa el archivo de configuración.', reason: 'EXPO_PUBLIC_API_URL is not set' },
  author: 'Emilia',
  categoryGroup: 'Categoría',
  peopleLabel: 'Participan',
  iconButton: { standard: 'Favorito', onAction: 'Agregar', disabled: 'Cerrar' },
  footer: 'Aquí irán las reacciones',
  people: ['Ana', 'Beto', 'Caro', 'Dani', 'Eli', 'Fran', 'Gabi'],
  idea: { title: 'Picnic en el parque', description: 'Los enlaces no se abren: https://example.com' },
  plan: { title: 'Noche de teatro', when: 'Sábado 20:00', where: 'Teatro del centro' },
};
