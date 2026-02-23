# ⚖️ AI-Based Legal Risk Analyzer (Hackmitten 2.0)

![License](https://img.shields.io/badge/License-MIT-blue.svg)
![Python](https://img.shields.io/badge/Python-3.9%2B-blue)
![React](https://img.shields.io/badge/React-18.x-61DAFB?logo=react&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.x-white?logo=flask&logoColor=black)

An advanced, AI-powered document analysis platform designed to automatically assess, categorize, and mitigate legal risks in contracts. Ensure your agreements are balanced, safe, and transparent before you sign them.

---

## ✨ Features

- **📄 Multi-Format Support:** Upload contracts natively in `TXT`, `PDF`, or `DOCX` formats.
- **🔍 Deep Risk Assessment:** Automatically detects high-risk clauses such as unlimited liability, unbalanced termination rights, payment terms, and restrictive confidentiality terms.
- **🤖 AI-Powered Recommendations:** Generates contextual, balanced replacements and alternatives for risky clauses (powered by Zero-Shot Classification and NLP models).
- **🏷️ Entity Extraction:** Identifies and highlights monetary values, dates, organizations, and key personnel.
- **⚡ Fast & Caching Mechanism:** Uses an MD5 hash-based caching system to prevent redundant processing of identical contracts, saving time and resources.
- **🎨 Modern UI:** Sleek, responsive React frontend tailored for an intuitive user experience.

---

## 🏗️ Architecture Stack

### Backend (Python/Flask)
- **Framework:** Flask & Flask-CORS
- **NLP & AI:** HuggingFace `transformers` (BART Zero-Shot), `spaCy` (NER)
- **Document Processing:** `PyPDF2`, `python-docx`
- **Other:** Hash-based caching, structured JSON API responses

### Frontend (React)
- **Core:** React.js 18 (Bootstrapped with Create React App)
- **Styling:** Tailwind CSS + PostCSS
- **Data Visualization & Export:** `recharts`, `jspdf`, `html2canvas`

---

## 🚀 Getting Started

Follow the steps below to set up both the backend and frontend locally.

### Prerequisites
- [Node.js](https://nodejs.org/) (v16 or higher)
- [Python](https://www.python.org/downloads/) (3.9 or higher)

### 1. Clone the Repository
```bash
git clone https://github.com/iamdheerajjain/Hackmitten2.0.git
cd Hackmitten2.0
```

### 2. Backend Setup
Navigate to the `backend` directory, set up a virtual environment, and install all python dependencies:

```bash
cd backend

# Create a virtual environment
python -m venv .venv

# Activate the virtual environment
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
# source .venv/bin/activate

# Install requirements
pip install -r ../requirements.txt

# Download the spaCy English model for Entity Extraction
python -m spacy download en_core_web_sm

# Run the API
python main.py
```
*The Flask backend will start on `http://127.0.0.1:5000`.*

### 3. Frontend Setup
Open a new terminal window, navigate to the `react-frontend` directory, install dependencies, and start the development server:

```bash
cd react-frontend

# Install node modules
npm install

# Start the development server
npm start
```
*The React frontend will start on `http://localhost:3000` and automatically open in your default browser.*

---

## 🧠 How The API Works

- **`POST /analyze-contract/`**: Takes a file upload (`.txt`, `.pdf`, `.docx`). It extracts text, sanitizes input, and processes it via NLP models. It scores risk factors across 6 major compliance categories (liability, termination, confidentiality, payment terms, intellectual property, indemnity) and returns a fully structured JSON response with AI recommendations.
- **`GET /health`**: Health check to ensure the backend is responsive.

---

## 🤝 Contributing
Contributions, issues, and feature requests are welcome!

---

**Built with ❤️ for Hackmitten 2.0**
