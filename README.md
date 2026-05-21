# 🛡️ DigiAuditor Pro

An elegant, client-side, AI-powered audit co-pilot designed to streamline **ISO 9001:2015 (Quality)** and **ISO 14001:2015 (Environmental)** compliance audits. It enables lead auditors to compile field observations, run audits using local or remote LLMs, dynamically customize templates, and manage, verify, and export findings.

---

## 🚀 Getting Started

### 📋 Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v20.0.0 or higher recommended).

### 🛠️ Installation & Execution

1. Navigate to the project directory:
   ```bash
   cd DigiAuditor
   ```

2. The dependencies are already installed! If you ever need to reinstall, run:
   ```bash
   npm install
   ```

3. Start the local development server:
   ```bash
   npm run dev
   ```

4. The application will start and automatically open in your default browser at:
   **`http://localhost:3000/`**

---

## 🌟 Key Features

* **🔮 Dual ISO Standards Support**: Choose between ISO 9001 (Quality Management), ISO 14001 (Environmental Management), or a combined Integrated Management System (IMS) mode.
* **✍️ 1. Dynamic Prompt Engine**: Customize the core AI system instructions. Load background text/markdown prompt files dynamically or use the built-in professional lead auditor templates.
* **📂 2. Audit Notes Compiler**: Drag-and-drop multiple audit record files (`.txt`, `.md`, `.json`, `.csv`, `.docx`). Automatically parses Microsoft Word files offline on the client side using Mammoth.js. The app compiles their contents into an editable unified notepad in real-time.
* **🤖 Multi-Engine LLM Adapters**:
  * **Google Gemini API**: Fast and high-fidelity audits directly from your browser.
  * **Ollama (Local LLM)**: Run completely offline and private queries (e.g. `llama3` or `mistral`) keeping confidential corporate data completely secure inside your local computer.
  * **Local Sandbox Mode**: Instantly generates rich, high-fidelity mock findings to test-drive features immediately.
* **📊 Analytics Dashboard**: Colored cards summarizing total findings, major non-conformities, minor non-conformities, opportunities for improvement (OFI), and conformities.
* **✏️ Workable Findings Grid**:
  * Inline dropdowns to reclassify standards, clauses, or types.
  * Modal detail editor for fine-grained descriptions.
  * Direct confirmation status checkboxes.
  * Add custom findings manually and delete entries easily.
* **💾 Multi-Format Exports**: Download your finalized grid as **JSON**, **CSV** spreadsheet, or print a beautifully formatted executive audit report (optimized for PDF generation!).
