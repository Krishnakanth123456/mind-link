# CodeReason+ – Developer Decision Intelligence Tool

**CodeReason+** is an advanced VS Code extension designed to capture and manage the *reasoning* behind your code decisions, helping teams prevent knowledge silos and reduce technical debt.

## 🚀 Features

### 1. 🧠 Capture Decision Context
Stop writing comments that only say *what* the code does. Use `Ctrl + Alt + R` to document **why** a specific implementation was chosen.

### 2. 🤖 AI-Suggested Explanations
Get a head start with AI-generated suggestions that analyze your selected code and propose a likely reason for its existence.

### 3. 📜 Decision History Tracking
When logic evolves, the reasoning should too. CodeReason+ maintains a history of decisions for each block, allowing future developers to see the evolution of the implementation.

### 4. 🕵️ Knowledge Silo Detection
Receive proactive warnings when large functions (>20 lines) lack documented reasoning. Ensure that complex logic is never left unexplained.

### 5. ⚠️ Code Change Alerts
If you modify code that has an associated decision block, the extension will remind you to update the explanation if the logic has changed.

### 6. 📊 Project Knowledge Reports
Generate a comprehensive `codereason-report.md` for your entire project to review all documented decisions in one place.

## 🛠️ Commands

- `Add Code Reason`: `Ctrl + Alt + R` (Mac: `Cmd + Alt + R`)
- `Update Decision`: Update the history of a decision.
- `Generate CodeReason Report`: Create a Markdown summary of all project reasoning.

## 🔍 Why Document Reasoning?

**Knowledge Silos** occur when critical information about a project exists only in the minds of a few developers. When those developers leave or move to other tasks, the "why" behind the code is lost.

Documenting reasoning:
- **Reduces Fear of Change**: Future developers can confidently refactor code when they understand its original constraints.
- **Speeds Up Onboarding**: New team members can quickly grasp the logic behind complex systems.
- **Prevents Regression**: Understanding *why* a "weird" fix exists prevents others from "optimizing" it away and reintroduced the bug.

## 💻 Installation & Development

1. Open this project in VS Code.
2. Run `npm install` to install dependencies.
3. Press `F5` to launch the **Extension Development Host**.
4. Start documenting your decisions!

---
*Built with ❤️ for developers who care about the future of their codebase.*
