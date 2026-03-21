# Automata Theory Visualizer

An interactive, web-based tool for students and developers to visualize and understand the fundamental algorithms of automata theory.

## 🚀 Key Features

- **NFA to DFA Conversion**: Implements the **Subset Construction Algorithm** to transform Non-deterministic Finite Automata into Deterministic Finite Automata.
- **ε-NFA to NFA Conversion**: Demonstrates the removal of epsilon transitions by computing **Epsilon Closures** and determining equivalent direct transitions.
- **Regex to NFA Conversion**: Uses **Thompson's Construction Algorithm** to convert regular expressions (supporting `|`, `*`, and concatenation) into equivalent NFAs.
- **Step-by-Step Visualization**: Manually step through each logic transition or watch the process unfold with "Play/Pause" controls.
- **Interactive Graphs**: High-quality graph rendering using **Cytoscape.js** for states (Q), transitions (δ), and final states (F).
- **Modern UI**: A sleek, "glassmorphism" dark theme with festive feedback (confetti) upon algorithm completion.

## 🛠️ Technology Stack

- **Core**: Vanilla HTML5, CSS3, and modern ES6+ JavaScript.
- **Visualization**: [Cytoscape.js](https://js.cytoscape.org/) for interactive state-transition diagrams.
- **Effects**: [Canvas Confetti](https://www.npmjs.com/package/canvas-confetti) for celebratory UI polish.
- **Fonts**: Google Fonts (Inter & Outfit).

## 📂 Project Structure

- `index.html`: Main interface and application shell.
- `style.css`: The "Glass UI" design system and dark theme styles.
- `script.js`: Core automata engines, algorithm logic, and graph orchestration.
- `package.json`: Project configuration and dependency management.

## 🏁 Getting Started

To run the application locally:

1. Clone the repository.
2. Open `index.html` in any modern web browser or run `npm start` (requires `npx serve`).

---
&copy; 2026 Automata Visualizer. Built with &hearts; for CS Students.
