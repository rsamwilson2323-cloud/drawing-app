# 🎨 Pro Drawing Studio

Pro Drawing Studio is a modern, professional **vector-style drawing editor** built with **HTML5 Canvas, Vanilla JavaScript, and CSS3** — inspired by tools like **Figma, Excalidraw, Canva Whiteboard, and Adobe Illustrator**.

It runs entirely in the browser with **no frameworks**, using a pure object-based rendering engine, an infinite pannable/zoomable canvas, and a glassmorphic UI with dark/light themes.

---

# 🚀 Project Overview

This project demonstrates real-world applications of:

🖼️ HTML5 Canvas 2D rendering

🧩 Object-based vector engine (non-destructive editing)

🖱️ Advanced pointer input (draw, drag, resize, rotate, pan, zoom)

🎨 Modern UI/UX design (glassmorphism, responsive layout)

⌨️ Professional keyboard shortcuts workflow

Everything — shapes, text, images — stays as **editable objects** you can move, resize, rotate, restyle, or delete at any time.

---

# ✨ Features

🖌️ **Multiple Tools** — Pencil, Brush, Eraser, Line, Arrow, Rectangle, Ellipse, Triangle, Diamond, Star, Heart, Text

🧠 **Object-Based Engine** — every stroke/shape is a live object, never flattened

🎯 **8-Handle Selection** — corner + midpoint resize handles plus a dedicated rotation handle

🧭 **Infinite Canvas** — smooth pan (middle mouse / Space) and zoom (Ctrl + Wheel) from 10% to 800%

🗂️ **Layers Panel** — reorder, rename, lock, hide, duplicate, delete

🕘 **History Panel** — snapshot-based Undo/Redo with jump-to and delete-state controls

🎛️ **Properties Panel** — live-editable X, Y, Width, Height, Rotation, Opacity, Stroke, Fill

✍️ **Inline Text Editor** — overlay-based typography with font, size, and color

📋 **Clipboard** — Copy, Cut, Paste, Duplicate

🖼️ **Image Import** — drop images onto the canvas as movable objects

💾 **Export Formats** — PNG, SVG, JSON (full project save/load)

🌗 **Dark / Light Mode** — one-click theme toggle

💎 **Glassmorphism UI** — modern, responsive, keyboard-friendly interface

---

# 🛠 Technologies Used

* HTML5 🧱

* CSS3 (Glassmorphism + CSS variables) 🎨

* Vanilla JavaScript (ES Modules) ⚡

* HTML5 Canvas 2D API 🖼️

* Web File / Blob APIs for import/export 💾

*No frameworks. No build step. No dependencies at runtime.*

---

# 📂 Project Structure

```id="proj01"

drawing-app

│

├── index.html

├── style.css

│

├── js

│   ├── main.js              # App bootstrap
│   ├── store.js             # Central state (objects, selection, camera)
│   ├── canvas.js            # Rendering engine
│   ├── input.js             # Mouse / touch / keyboard input
│   ├── tools.js             # Tool state & switching
│   ├── shapes.js            # Shape primitives + hit-testing
│   ├── selection.js         # 8-handle transform / rotation
│   ├── panels.js            # Layers / History / Properties panels
│   ├── history.js           # Undo / Redo snapshots
│   ├── clipboard.js         # Copy / Cut / Paste / Duplicate
│   ├── shortcuts.js         # Keyboard shortcuts
│   ├── contextMenu.js       # Right-click menu
│   ├── textEditor.js        # Inline text editing overlay
│   └── export.js            # PNG / SVG / JSON export & import
│
├── package.json
├── run.bat
└── README.md

```

---

# ⚙️ Installation

## 1️⃣ Download / Clone the Project

```id="dl01"

git clone https://github.com/your-username/drawing-app.git

cd drawing-app

```

Or download the ZIP and extract it.

---

## 2️⃣ Install Required Packages

```id="dl02"

npm install

```

If you don't have `package.json`, install manually:

```id="dl03"

npm install -g http-server

```

📌 Requires **Node.js** — download from https://nodejs.org/

---

# ▶️ How to Run the App

## 🪟 On Windows (one click)

Just double-click:

```id="run01"

run.bat

```

It will:

1. Check that Node.js is installed
2. Install dependencies on first run
3. Start a local server at **http://localhost:8080**
4. Open the app in your default browser

## 💻 On any OS

```id="run02"

npm start

```

Then open **http://localhost:8080** in your browser.

---

# 🕹️ How to Use

🖱️ **Left Click + Drag** — Draw or create the selected tool

✋ **Left Click on an object** — Select it

🎯 **Drag handles** — Resize (8 handles) or rotate (top handle)

🖲️ **Middle Mouse / Space + Drag** — Pan the canvas

🔍 **Ctrl + Mouse Wheel** — Zoom in/out around the cursor

🗑️ **Delete key** — Remove selected object(s)

↩️ **Ctrl + Z / Ctrl + Y** — Undo / Redo

📋 **Ctrl + C / V / X / D** — Copy / Paste / Cut / Duplicate

🖼️ **Import Image** — Add pictures onto the canvas

💾 **Export** — Save as PNG, SVG, or JSON project file

🌗 **Theme Toggle** — Switch between Dark and Light modes

---

# ⌨️ Keyboard Shortcuts

| Action        | Shortcut          |
| ------------- | ----------------- |
| Undo          | `Ctrl + Z`        |
| Redo          | `Ctrl + Y`        |
| Copy          | `Ctrl + C`        |
| Paste         | `Ctrl + V`        |
| Cut           | `Ctrl + X`        |
| Duplicate     | `Ctrl + D`        |
| Delete        | `Delete`          |
| Pan Canvas    | `Space + Drag`    |
| Zoom In / Out | `Ctrl + Wheel`    |

---

# 📸 Preview

Live **vector editing** with 8-handle resize, rotation, layers, and history.

Fully responsive UI with glassmorphic dark/light themes.

*(You can add screenshots or a demo GIF here later.)*

---

# 🎯 Use Cases

📚 Frontend / Canvas learning project

🎓 College mini or major project

🎨 Whiteboard / diagramming tool

💼 Portfolio project showcase

🏆 Hackathon project

🧩 Base for a full design tool clone (Figma / Excalidraw style)

---

# 🚧 Future Enhancements

👥 Real-time collaboration (multi-user cursors)

☁️ Cloud project save / load

🧱 More shape primitives and connectors

🖋️ Advanced typography (rich text, alignment)

📄 PDF export

🎞️ Frames / pages support

🤖 AI-assisted shape recognition and auto-layout

---

# 👨‍💻 Author

**Sam Wilson**

AI & Full-Stack Developer

💡 AI | IoT | Computer Vision | Web Projects

🌐 GitHub

https://github.com/rsamwilson2323-cloud

💼 LinkedIn

https://www.linkedin.com/in/sam-wilson-14b554385

---

# 📜 License

This project is licensed under the **MIT License**.

You are free to use, modify, and distribute it.

---

# ⭐ Support

If you like this project:

⭐ Star the repository

🍴 Fork it

🧠 Improve it
