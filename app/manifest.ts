import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tuki',
    short_name: 'Tuki',
    description: 'Tu gestión de turnos',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#5433eb',
    icons: [
      {
        src: '/tuki.png',
        sizes: 'any',
        type: 'image/png',
      },
    ],
  }
}
