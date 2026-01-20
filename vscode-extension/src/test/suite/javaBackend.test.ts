import * as assert from 'assert';
import * as vscode from 'vscode';
import { JavaBackend } from '../../javaBackend';

suite('JavaBackend Test Suite', () => {
    let backend: JavaBackend;

    suiteSetup(() => {
        backend = new JavaBackend();
    });

    test('JavaBackend should be instantiated', () => {
        assert.ok(backend);
    });

    test('parseJavaOutput should parse provider', () => {
        const output = 'Provider: AWS\nResources: 5';
        const result = backend.parseJavaOutput(output);
        
        assert.strictEqual(result.provider, 'AWS');
        assert.strictEqual(result.resourceCount, 5);
        assert.strictEqual(result.success, false); // No success indicator
    });

    test('parseJavaOutput should detect success', () => {
        const output = '✓ Generation completed successfully!\nProvider: AWS\nResources: 3';
        const result = backend.parseJavaOutput(output);
        
        assert.strictEqual(result.success, true);
        assert.strictEqual(result.provider, 'AWS');
        assert.strictEqual(result.resourceCount, 3);
    });

    test('parseJavaOutput should detect errors', () => {
        const output = '❌ Error: Java not found\nError: Maven execution failed';
        const result = backend.parseJavaOutput(output);
        
        assert.strictEqual(result.success, false);
        assert.ok(result.errors.length > 0);
    });

    test('parseJavaOutput should detect warnings', () => {
        const output = '⚠️ Warning: Some resources may not be fully configured';
        const result = backend.parseJavaOutput(output);
        
        assert.ok(result.warnings.length > 0);
    });
});

