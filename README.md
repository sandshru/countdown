# Countdown Widget

A departure-board-styled countdown timer. Embeds in SharePoint, Teams, Confluence, or any webpage via iframe or Web Component.

**Live widget:** https://sandshru.github.io/countdown/  
**Embed template:** https://sandshru.github.io/countdown/embed.html

---

## Embedding

### Option 1 — iframe (recommended for most stakeholders)

Works anywhere HTML is accepted: SharePoint Embed web part, Teams tabs, Confluence, email templates.

```html
<iframe
  src="https://sandshru.github.io/countdown/"
  width="100%"
  height="280"
  style="border:none;display:block;"
  title="Countdown"
  loading="lazy"
></iframe>
```

**SharePoint:** Insert → Embed → paste the snippet above.

### Option 2 — Web Component (for developers)

For pages where you control the HTML directly.

```html
<script src="https://sandshru.github.io/countdown/widget.js"></script>
<countdown-board></countdown-board>
```

To point at a different config source:

```html
<countdown-board config-url="https://your-host/config.json"></countdown-board>
```

---

## Updating the deadline

Edit `config.json` and push. The widget polls every 60 seconds — no redeployment needed.

```json
{
  "eventName": "Your Event Name",
  "stationName": "YOUR ORGANISATION",
  "originalDeadline": "2027-01-01T00:00:00",
  "deadline": "2027-01-01T00:00:00",
  "timezone": "Europe/London",
  "description": "A short description shown in the ticker."
}
```

| Field | Purpose |
|---|---|
| `eventName` | Displayed below the station name |
| `stationName` | Header title (all caps) |
| `originalDeadline` | The original target — **do not change this** |
| `deadline` | The current target — update this when the deadline changes |
| `description` | Scrolling marquee text |
| `borderColour1` | Outer border colour (any CSS colour value) |
| `borderColour2` | Inner border colour (any CSS colour value) |

**Status logic:** if `deadline` is later than `originalDeadline`, the widget switches from **ON TIME** (green) to **DELAYED +Xd Yh** (red) automatically.

---

## File structure

```
index.html    — the widget (GitHub Pages root)
widget.js     — Web Component definition (<countdown-board>)
embed.html    — live preview + copy-paste embed snippets
config.json   — deadline configuration
README.md     — this file
```
