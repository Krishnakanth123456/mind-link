# CodeReason – Prevent Knowledge Silos

## What are Knowledge Silos in Software Development?
Knowledge silos occur when critical information about a project—specifically the *reasoning* behind implementation choices—is confined to a single person or a small group. This makes it difficult for other team members to understand, maintain, or modify the code efficiently.

## Why Documenting Reasoning is Important
Most code comments focus on *what* the code does, which can often be inferred from reading the code itself. However, the *why* (the context, the trade-offs, the external constraints) is often lost over time. Documenting the reasoning helps:
- Prevent regression bugs by explaining non-obvious constraints.
- Speed up onboarding for new developers.
- Facilitate better code reviews by providing context.

## How This Extension Helps
**CodeReason** makes it easy to add structured explanations directly in your source files and track them globally across your project. It provides:
- **Easy Insertion:** Quickly add reasoning comments with a keyboard shortcut.
- **Project Visibility:** A dedicated explorer panel to see all reasons documented in your project.
- **Seamless Context:** Hover over code to immediately see the reasoning in a tooltip.
- **Persistence:** Metadata is stored in `.codereason/reasons.json` for easy versioning.

## Features
- **Add Code Reason:** Select a block of code and press `Ctrl + Alt + R`. Enter your explanation, and it will be inserted as a structured comment.
- **Multi-Language Support:** Detects the file language (JS/TS, Python, HTML, etc.) and uses the appropriate comment syntax.
- **Hover Explanation:** Hover over a documented line to see the reasoning.
- **Explorer Sidebar:** View all documented explanations in the "CodeReason Explorer" panel in the Activity Bar.
- **Edit & Delete:** Manage your reasons directly from the explorer panel.

## Installation and Setup
1. Open this project in Visual Studio Code.
2. Run `npm install` to install dependencies.
3. Press `F5` to open a new VS Code window with the extension loaded.
4. Open any file, select some code, and use the command palette (`Ctrl+Shift+P`) to run "Add Code Reason" or use the shortcut `Ctrl+Alt+R`.

## Project Structure
- `src/extension.ts`: Main entry point, command registration, and decorators.
- `src/reasonManager.ts`: Handles JSON storage and comment parsing logic.
- `src/explorerProvider.ts`: Implementation of the sidebar tree view.
- `src/hoverProvider.ts`: Hover tooltip implementation.
- `.codereason/reasons.json`: Stores reasoning metadata in your workspace.

---
Empower your team by documenting the *reasoning* behind your code today!
