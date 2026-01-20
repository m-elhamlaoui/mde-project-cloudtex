import * as assert from 'assert';
import * as vscode from 'vscode';
import { NLPCodeLensProvider } from '../../codeLensProvider';

suite('CodeLens Test Suite', () => {
    let provider: NLPCodeLensProvider;

    suiteSetup(() => {
        provider = new NLPCodeLensProvider();
    });

    test('CodeLensProvider should be instantiated', () => {
        assert.ok(provider);
    });

    test('CodeLensProvider should provide code lenses', async () => {
        const doc = await vscode.workspace.openTextDocument({
            content: 'Create VPC: test-vpc',
            language: 'nlp'
        });

        const token = new vscode.CancellationTokenSource().token;
        const codeLenses = await provider.provideCodeLenses(doc, token);

        
        assert.ok(codeLenses);
        assert.ok(codeLenses.length > 0);
    });
});

