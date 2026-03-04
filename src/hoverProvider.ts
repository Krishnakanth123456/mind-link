import * as vscode from 'vscode';
import { ReasonManager, CodeReason } from './reasonManager';

export class CodeReasonHoverProvider implements vscode.HoverProvider {
  constructor(private reasonManager: ReasonManager) {}

  public provideHover(document: vscode.TextDocument, position: vscode.Position, token: vscode.CancellationToken): vscode.ProviderResult<vscode.Hover> {
    const reasons = this.reasonManager.getReasonsForFile(document.fileName);
    const line = position.line + 1;
    const reason = reasons.find(r => r.line === line);

    if (reason) {
      const markdown = new vscode.MarkdownString();
      markdown.appendMarkdown(`**CodeReason Explanation:**\n\n`);
      markdown.appendMarkdown(`${reason.reason}\n\n`);
      markdown.appendMarkdown(`---\n`);
      markdown.appendMarkdown(`*Author: ${reason.author}*\n\n`);
      markdown.appendMarkdown(`*Date: ${reason.date}*`);
      
      return new vscode.Hover(markdown);
    }

    return null;
  }
}
