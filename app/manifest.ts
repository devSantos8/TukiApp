import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Shiftly',
    short_name: 'Shiftly',
    description: 'Tu gestión de turnos',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#5433eb',
    icons: [
      {
        src: '/shiftly.png',
        sizes: 'any',
        type: 'image/png',
      },
    ],
  }
}
