# fl150-filler
# CaliDiv: Divorce Financial Disclosure Prep for California

**California FL-150 expense organization tool for divorce financial disclosures**

Live demo: https://razvodvca.com/fl150q   
Repository: https://github.com/RazvodvCA/fl150-filler

---

## Overview

CaliDiv is a web application that helps users organize monthly expense information for **Section 13 of California Form FL-150, Income and Expense Declaration**.

California divorce financial disclosures can be confusing because users must break down monthly expenses into court-defined categories. Section 13 of FL-150 is especially difficult because the official categories are broad, while real-life expenses are much more detailed.

This project simplifies that process through a guided questionnaire. Instead of asking users to interpret the official form directly, CaliDiv asks plain-language questions about common expenses and organizes the answers into the appropriate FL-150-style categories.

> **Important:** This project is a document preparation and expense organization tool. It does **not** provide legal advice, does not replace an attorney, and is not affiliated with the California courts.

---

## Capstone Context

This project was created as part of the **AI Agents: Intensive Vibe Coding Capstone Project**.

The application was developed using **Antigravity** and AI-enabled development workflows. AI agents were used selectively to accelerate development, assist with implementation, and support rapid iteration.

Because this project operates in a legal-adjacent domain, deterministic rule-based logic was intentionally used for expense categorization, validation, and calculations. This reduces unnecessary risk from open-ended AI behavior and makes the application more predictable, traceable, and reliable.

---

## Problem

Divorce is already emotionally and financially stressful. On top of that, California divorce participants must complete detailed financial disclosure documents that follow specific legal formatting expectations.

A major pain point is **Form FL-150, Section 13**, which asks for monthly expenses such as:

* rent or mortgage,
* utilities,
* groceries,
* transportation,
* childcare,
* insurance,
* medical expenses,
* entertainment,
* installment payments,
* and other recurring costs.

The form provides limited guidance, so users may struggle with questions like:

* Which category should an expense go into?
* Did I forget an expense?
* Should this be monthly, annualized, or averaged?
* What if my real expenses do not match the form categories neatly?

This creates unnecessary confusion for people who are often already overwhelmed.

---

## Solution

CaliDiv provides a guided questionnaire that breaks down the broad FL-150 expense categories into smaller, more understandable questions.

The application helps users:

1. Enter monthly expense amounts in plain-language fields.
2. Avoid free-text mistakes through strict numeric validation.
3. Organize expenses into FL-150-style categories.
4. Review a structured expense summary.
5. Use the output as preparation for completing the official court form.

The goal is to reduce cognitive load and make the financial disclosure preparation process more approachable.

---

## Key Features

* Guided questionnaire for monthly expenses
* FL-150 Section 13-focused expense organization
* Plain-language prompts instead of legal terminology
* Numeric-only input validation
* Decimal separator enforcement using the U.S. `.` format
* No names, addresses, SSNs, account numbers, or other PII requested
* Structured output summary
* Responsive web interface
* Deployed live on Google Cloud Run
* Unit-tested core logic

---

## Security and Privacy by Design

CaliDiv was intentionally designed to avoid collecting personally identifiable information.

The application does **not** ask for:

* names,
* addresses,
* phone numbers,
* Social Security numbers,
* bank account numbers,
* dates of birth,
* case numbers,
* or any other personal identifiers.

Expense fields are restricted to numeric input only. This means users cannot accidentally enter personal information into the form fields.

The application also enforces `.` as the decimal separator. This prevents confusion between U.S. and European number formats, such as:

* U.S.: `1234.56`
* European-style: `1234,56`

This design improves both privacy and data quality.

---

## AI / Agentic Design Notes

AI agents were used in the development workflow, but the application does not rely on open-ended AI reasoning for deterministic calculations.

This was an intentional design decision.

Tools for filling out legal forms require:

* consistency,
* reproducibility,
* clear validation,
* predictable outputs,
* and minimal hallucination risk.

For that reason, expense mapping, calculations, and validation were implemented as explicit software logic rather than delegated to an LLM.

Future versions could add more conversational AI guidance, but only with guardrails appropriate for a legal-adjacent domain.

---

## Tech Stack

Based on the repository structure, the project uses:

* **Python / Flask** backend
* **HTML / CSS / JavaScript** frontend
* JSON-based form schema
* Unit tests for key logic
* Google Cloud Run deployment
* Antigravity-assisted development workflow

---

## Project Structure

```text
fl150-filler/
├── app.py                 # Flask application
├── form_schema.json       # Expense question/category schema
├── requirements.txt       # Python dependencies
├── Procfile               # Deployment process configuration
├── static/                # CSS and JavaScript assets
├── templates/             # HTML templates
├── assets/                # Project assets
└── README.md
```

---

## Running Locally

Clone the repository:

```bash
git clone https://github.com/RazvodvCA/fl150-filler.git
cd fl150-filler
```

Create and activate a virtual environment:

```bash
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the application:

```bash
python app.py
```

Then open:

```text
http://localhost:5000
```

---

## Deployment

The application is deployed on **Google Cloud Run** and is available as a live web application:

https://fl150-filler-463706450061.us-west1.run.app/

Cloud Run was selected because it supports:

* containerized deployment,
* managed infrastructure,
* public web access,
* scalable execution,
* and simple deployment for lightweight web applications.

---

## Testing

Core application behavior is covered with unit tests, including validation and expense-processing logic.

Run tests with:

```bash
python -m pytest
```

If `pytest` is not installed:

```bash
pip install pytest
python -m pytest
```

---

## Limitations

CaliDiv is a capstone project and proof-of-concept. It currently focuses on expense organization for Section 13 of Form FL-150.

Current limitations:

* It does not provide legal advice.
* It does not file court forms.
* It does not determine legal strategy.
* It does not replace attorney review.
* It does not currently generate a completed official PDF.
* It focuses only on a specific portion of the California divorce disclosure process.

---

## Future Work

Future improvements could include:

* generating a draft FL-150 PDF,
* expanding support to additional California divorce forms,
* adding multilingual support,
* adding secure save-and-resume functionality,
* adding a conversational guided assistant with strict guardrails,
* adding completeness checks,
* adding warnings for inconsistent or missing expense entries,
* improving accessibility,
* and expanding test coverage.

---

## Legal Disclaimer

This project is for educational and document-preparation support purposes only.

It does not provide legal advice, does not create an attorney-client relationship, and should not be relied on as a substitute for consulting a licensed attorney or reviewing official California court instructions.

Users are responsible for verifying all information before submitting any court documents.

---

## Author

Created by **@alisatl**
AI Agents: Intensive Vibe Coding Capstone Project

