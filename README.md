# SWS Calendario 2027

Aplicación web progresiva (PWA) para organizar carreras de resistencia de karting de 2027. React + Vite + Supabase.

## Funciones
- Registro e inicio de sesión con correo y contraseña.
- Calendario mensual y agenda diaria.
- Listado cronológico y búsqueda por circuito/provincia.
- Crear, editar y eliminar carreras compartidas.
- Campos: circuito, provincia, fecha, duración, pilotos, observaciones y enlace del evento.
- Actualización en tiempo real entre usuarios.
- Instalable en Android y iPhone desde el navegador.

## Configuración de Supabase
1. Crea un proyecto en https://supabase.com/dashboard.
2. En SQL Editor ejecuta todo el archivo `supabase/schema.sql`.
3. En Project Settings > API copia Project URL y la clave publicable (anon/public). Nunca uses `service_role` en el navegador.
4. Configura las variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en el hosting.

## Publicación en Vercel
1. Importa este repositorio en https://vercel.com/new.
2. Framework: Vite. Build command: `npm run build`. Output directory: `dist`.
3. Añade las dos variables de entorno de Supabase y despliega.

También se puede publicar con GitHub Pages mediante Actions, configurando las variables de entorno durante el build.

## Desarrollo local
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Seguridad y permisos
La tabla usa RLS: solo usuarios autenticados pueden leer, crear, editar y borrar carreras. Todos los usuarios registrados tienen los mismos permisos de edición y borrado. El campo `created_by` identifica quién creó cada registro.

## Estado
El código inicial está en GitHub. La aplicación no estará operativa con datos compartidos hasta configurar Supabase y desplegar el frontend. Debe ejecutarse `npm run build` y probarse en el entorno de despliegue antes de considerarla lista.