# Remi Dawgs play register

A front-end point-of-sale play register for Hollis and King. It is a pretend West Virginia hotdog, flavor-fused soda, and lemonade stand named after their blue heeler, Remi. Sample prices only. Nothing is saved on a server.

## Open it

Serve this folder over HTTP (a service worker and the home-screen install need a web address, not a file opened from the desktop):

```bash
python3 -m http.server 8080
```

Then open the site on an iPad in Safari. Use Share → Add to Home Screen for the full-screen app. After the first load it works offline.

The stand code is `1234`.

## King edits two files

- `js/config.js` — `PASSCODE` is the launch keypad code. `TAX_PERCENT` is the tax (6 means 6%).
- `js/menu.js` — sample items and prices.

## Deploy

`render.yaml` is a Render static site. Publish path is `.` and there is no build command. The site uses relative paths, so it can live at a domain root such as `app.remidawgs.com`.
