# MY FASHION WORLD — Full-Stack Fashion E-Commerce

Discover Your Style. Define Your World.

## Running in VS Code

1. **Extract** `my-fashion-world-vscode.zip` and open the folder in **VS Code** (`File -> Open Folder...`).
2. **Requirements**: Node.js `v20+` (tested on `v22+`).
3. **Install dependencies** in the VS Code integrated terminal (`Ctrl+\``):
   ```bash
   npm install
   ```
4. **Configure environment (optional)**:
   Copy `.env.example` to `.env` if you want to set a fixed `ADMIN_PASSCODE`:
   ```bash
   cp .env.example .env
   ```
   If `ADMIN_PASSCODE` is left empty, open `/admin` in the browser to claim your administrator credentials via the first-run setup screen.
5. **Start the full-stack dev server**:
   ```bash
   npm run dev
   ```
   Or press **F5** in VS Code using the included `.vscode/launch.json` configuration.
6. **Open in browser**:
   - Storefront: `http://localhost:3000`
   - Admin Console: `http://localhost:3000/admin` (or click **Admin Console** in the footer)

## Production Build

```bash
npm run build
npm start
```
