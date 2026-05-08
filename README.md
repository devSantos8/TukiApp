# Tuki 

Una aplicación web progresiva (PWA) diseñada para simplificar el registro de horas laborales y automatizar el cálculo de pagos en tiempo real. Construida con un enfoque estricto en la experiencia de usuario (UX), interfaces fluidas y arquitectura limpia.

## Características Principales

*   **Registro Anti-Fricción:** Interfaz optimizada para el ingreso rápido de horas y turnos mediante controles táctiles y botones de incremento rápido.
*   **Cálculo Dinámico:** Motor de cálculo en tiempo real que soporta la modificación del valor de la hora de trabajo sin alterar el historial financiero de meses cerrados.
*   **Generación de Reportes:** Exportación automatizada de resúmenes mensuales a formato imagen, optimizados para ser compartidos instantáneamente vía WhatsApp o correo electrónico.
*   **Persistencia en la Nube:** Sincronización de datos en tiempo real mediante Firebase Firestore, garantizando la disponibilidad y seguridad de la información.
*   **Diseño Responsivo y Animado:** Interfaz construida con HeroUI y Framer Motion, ofreciendo retroalimentación visual inmediata y un diseño que se adapta perfectamente a dispositivos móviles y de escritorio.

## Stack Tecnológico

*   **Frontend:** Next.js 16 (App Router), React 19, TypeScript.
*   **Estilos y UI:** Tailwind CSS v4, HeroUI.
*   **Animaciones:** Framer Motion.
*   **Iconos:** Lucide React.
*   **Backend / Base de Datos:** Firebase.
*   **Utilidades:** `html-to-image` (Generación de comprobantes).

## Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

- **Node.js** (v18 o superior)
- **npm** (v9 o superior) o **yarn**

## Instalación y Despliegue Local

Sigue estos pasos para levantar el entorno de desarrollo local:

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/tuki.git
cd tuki
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crea un archivo `.env.local` en la raíz del proyecto y configura tus credenciales de Firebase:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=tu_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=tu_app_id
NEXT_PUBLIC_FIREBASE_VAPID_KEY=tu_vapid_public_key
```

La clave VAPID se obtiene en Firebase Console, en la configuración de Cloud Messaging.

### 4. Ejecutar el servidor de desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador para ver la aplicación en ejecución.


## Scripts Disponibles

| Comando | Descripción |
|---------|------------|
| `npm run dev` | Inicia el servidor de desarrollo con recarga automática |
| `npm run build` | Compila la aplicación para producción |
| `npm start` | Inicia el servidor de producción |
| `npm run lint` | Ejecuta ESLint para verificar la calidad del código |

