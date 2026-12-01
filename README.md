# TextSleuth

**Pure Statistical & Rule-Based AI Text Detector & Redrafter** — hosted on GitHub Pages with **0% AI and 0% Machine Learning**.

## Features

- **100% Deterministic & Client-Side:** Runs entirely in the browser with zero external LLM APIs, neural networks, or ML models.
- **Web-Content & HTML Support:** Fetch public URLs (via CORS proxy with boilerplate stripping) or paste raw HTML/text directly.
- **Advanced Statistical Telemetry:**
  - **Sentence Burstiness:** Coefficient of Variation ($CV = \sigma / \mu$), Fano Factor ($\sigma^2 / \mu$), and per-sentence Automated Readability Index (ARI) variance.
  - **Information Theory & Lexical Richness:** Normalized Shannon Entropy, Yule's K Characteristic, Moving-Average Type-Token Ratio (MATTR), Hapax Legomena Ratio, Bigram Repetition, and Zipf's Law $R^2$ fit.
  - **Rule-Based Fingerprints:** Weighted LLM cliché/hedging lexicon, formal transition cadence, contraction ratio, passive voice heuristics, and em-dash density.
- **Sentence-Level Forensic Heatmap:** Highlights every sentence and explains exact mathematical & rule triggers on click.
- **Algorithmic Redrafter (De-AI Engine):** Deterministically replaces AI clichés, trims repetitive formal transitions, naturalizes contractions, normalizes em-dashes, and restructures sentence burstiness with a live Before/After score comparison and word-level diff.

## Hosting on GitHub Pages

1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions** (uses `.github/workflows/deploy.yml`) or **Deploy from a branch** (`main` / `/ (root)`).
4. Your app will be live at `https://<username>.github.io/ai-detector/`.
