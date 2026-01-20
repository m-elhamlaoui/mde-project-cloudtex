import * as vscode from 'vscode';

/**
 * CodeLens Provider for .nlp files
 * Adds "Generate Terraform" button above NLP content
 */
export class NLPCodeLensProvider implements vscode.CodeLensProvider {
  private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  public readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

  constructor() {
    vscode.workspace.onDidChangeConfiguration(() => {
      this._onDidChangeCodeLenses.fire();
    });
  }

  provideCodeLenses(document: vscode.TextDocument, token?: vscode.CancellationToken): vscode.CodeLens[] | Promise<vscode.CodeLens[]> {
    if (document.languageId !== 'nlp') return [];

    return [
      new vscode.CodeLens(new vscode.Range(0, 0, 0, 0), {
        title: '$(play) Generate Terraform',
        command: 'cloudinfragen.generateFromNLP',
        arguments: [document.uri.fsPath],
      }),
    ];
  }

  resolveCodeLens(codeLens: vscode.CodeLens): vscode.CodeLens {
    return codeLens;
  }
}
