# Deploy — Monsters World Web

## Destino

| Campo | Valor |
|-------|-------|
| Plataforma | Vercel |
| Proyecto | `monsters-world-web` |
| Scope | `lucas25rocks-projects` |
| Alias de producción | https://monsters-world-web.vercel.app |
| Build | Vite → `dist/` |
| Git integration | **No** (deploy manual) |

## Comando de deploy

```bash
npx vercel --prod --yes --scope lucas25rocks-projects
```

Sin `--scope`, el CLI puede resolver el scope personal y fallar con `Not authorized`. El proyecto ya está vinculado en `.vercel/project.json` (ignorado por git).

## Validación previa

```bash
npx tsc --noEmit --skipLibCheck
npm run build
npx vitest run
```

| Comando | Esperado |
|---------|----------|
| `npx tsc --noEmit --skipLibCheck` | Sin errores de tipos. |
| `npm run build` | Build de Vite en `dist/`. |
| `npx vitest run` | 11 archivos / 78 tests en verde. |

## Flujo recomendado

1. Validar con los tres comandos anteriores.
2. Commit y push a `main`.
3. Ejecutar el deploy manual.
4. Verificar que el alias responda **200**.

```powershell
Invoke-WebRequest -Uri "https://monsters-world-web.vercel.app" -Method Head
```

## Notas

- El proyecto **no está conectado a git**: cada push requiere un deploy manual.
- `.vercel/` y `dist/` están en `.gitignore`; no se versionan.
- El alias de producción responde 200 (verificado el 2026-12-04).
