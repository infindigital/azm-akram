# AZM-ARKAN website

Static site for azm-arkan.com. The files to upload are in `site/`; everything else builds them.

```bash
npm install
```

```bash
npm run build
```

| Path | What it holds |
| --- | --- |
| `src/pages/` | One file per page: title, description and content |
| `src/parts/` | Sections used on more than one page |
| `src/css/style.css` | All styles. Colours and spacing are at the top |
| `src/js/tower.js` | The 3D building on the home page |
| `src/js/main.js` | Menus, interactive demos and the enquiry form |
| `build.mjs` | Header, footer, service list, and the build itself |
| `site/` | The built site, ready to upload. Images and fonts live here |

## Putting it live

Page addresses are the same as on the previous site, so existing links keep working.

Two things exist only on the server and are not in this repository. Keep them when uploading:

- `api/enquiry.php`, which receives the enquiry form. The form sends the same fields as before (`name`, `reach`, `service`, `message`, `website`).
- `.htaccess`, if there is one, including the rule that shows `404.html`.
