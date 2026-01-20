// src/extension.ts
import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { JavaBackend } from './javaBackend';
import { StatusBarManager } from './statusBar';
import { NLPCodeLensProvider } from './codeLensProvider';
import { generateInfraJsonFromNlp } from './llmClient';
import { validateInfraJson } from './jsonValidator';

// Logger utility
const log = (message: string, data?: any) => {
    if (vscode.workspace.getConfiguration('cloudinfragen').get<boolean>('enableDebugLogging', false)) {
        console.log(`[CloudInfraGen] ${message}`, data || '');
    }
};

// Cloud resource types and keywords for autocompletion - ONLY types supported in Ecore model
const RESOURCE_TYPES = [
    'VPC', 'Subnet', 'SecurityGroup', 'LoadBalancer', 'RouteTable',
    'ComputeInstance', 'EC2', 'AutoScalingGroup',
    'Volume', 'EBS', 'StorageBucket', 'S3',
    'DatabaseInstance', 'RDS'
];

const PROVIDERS = ['AWS', 'Azure', 'GCP', 'Google Cloud Platform', 'Amazon Web Services', 'Microsoft Azure'];

const ATTRIBUTES = [
    'name', 'region', 'zone', 'availability zone', 'AZ', 'CIDR', 'cidr', 'IP', 'ip', 'address',
    'port', 'protocol', 'OS', 'os', 'operating system', 'image', 'AMI', 'ami', 'instance type',
    'size', 'capacity', 'engine', 'version', 'storage', 'encrypted', 'encryption', 'public',
    'private', 'subnet', 'security group', 'tags', 'tag', 'min', 'max', 'desired', 'minSize',
    'maxSize', 'desiredCapacity', 'cluster', 'container', 'runtime', 'trigger', 'throughput',
    'replica', 'multi-AZ', 'multiAZ', 'versioning', 'publicAccess', 'inbound', 'outbound',
    'rules', 'routes', 'assumeRole', 'actions', 'resources', 'key', 'metrics'
];

const KEYWORDS = [
    'create', 'add', 'deploy', 'configure', 'setup', 'with', 'in', 'on', 'for', 'to', 'from',
    'using', 'via', 'connect', 'link', 'attach', 'enable', 'disable', 'allow', 'deny'
];

// Global instances
let javaBackend: JavaBackend;
let statusBarManager: StatusBarManager;

/**
 * Extension activation function
 */
export function activate(extensionContext: vscode.ExtensionContext) {
    try {
        console.log('[CloudInfraGen] Extension activating...');
        log('Extension activating');

        // Initialize Java backend
        javaBackend = new JavaBackend();

        // Initialize status bar (kept)
        statusBarManager = new StatusBarManager();
        extensionContext.subscriptions.push(statusBarManager);

        // Register CodeLens provider for .nlp files (kept)
        const codeLensProvider = new NLPCodeLensProvider();
        extensionContext.subscriptions.push(
            vscode.languages.registerCodeLensProvider(
                { scheme: 'file', language: 'nlp' },
                codeLensProvider
            )
        );

        // Register commands (ONLY: Generate from JSON, Generate from NLP, Show Output)
        extensionContext.subscriptions.push(
            vscode.commands.registerCommand('cloudinfragen.generate', async () => {
                try {
                    await generateFromJson();
                } catch (error) {
                    handleError('JSON Generation Error', error);
                }
            }),

            vscode.commands.registerCommand('cloudinfragen.generateFromNLP', async (filePath?: string) => {
                try {
                    let targetPath = filePath;
                    if (!targetPath) {
                        const activeEditor = vscode.window.activeTextEditor;
                        if (activeEditor && activeEditor.document.languageId === 'nlp') {
                            targetPath = activeEditor.document.uri.fsPath;
                        } else {
                            vscode.window.showWarningMessage('Please open a .nlp file to generate infrastructure.');
                            return;
                        }
                    }
                    await generateFromNLPFile(targetPath);
                } catch (error) {
                    handleError('NLP Generation Error', error);
                }
            }),

            vscode.commands.registerCommand('cloudinfragen.showOutput', () => {
                javaBackend.showOutput();
            })
        );

        // Register completion provider for .nlp files (language support)
        extensionContext.subscriptions.push(
            vscode.languages.registerCompletionItemProvider(
                { scheme: 'file', language: 'nlp' },
                {
                    provideCompletionItems() {
                        return createCompletionItems();
                    }
                }
            )
        );

        // Register diagnostic provider for .nlp files (language support)
        const diagnosticCollection = vscode.languages.createDiagnosticCollection('nlp');
        extensionContext.subscriptions.push(diagnosticCollection);

        const validateDocument = (document: vscode.TextDocument) => {
            if (document.languageId === 'nlp') {
                const diagnostics = validateNLPDocument(document);
                diagnosticCollection.set(document.uri, diagnostics);
            }
        };

        if (vscode.window.activeTextEditor) {
            validateDocument(vscode.window.activeTextEditor.document);
        }

        extensionContext.subscriptions.push(
            vscode.workspace.onDidChangeTextDocument(e => validateDocument(e.document)),
            vscode.workspace.onDidOpenTextDocument(validateDocument)
        );

        console.log('[CloudInfraGen] Extension activated successfully');
        log('Extension activated successfully');
        vscode.window.showInformationMessage('CloudInfraGen extension activated successfully!');
    } catch (error: any) {
        console.error('[CloudInfraGen] ERROR activating extension:', error);
        log('Error activating extension', error);
        const errorMessage = error?.message || String(error);
        const stackTrace = error?.stack ? `\n\nStack: ${error.stack}` : '';
        vscode.window.showErrorMessage(`Failed to activate CloudInfraGen: ${errorMessage}${stackTrace}`);
    }
}

/**
 * Extension deactivation function
 */
export function deactivate() {
    log('Extension deactivating');
}

/**
 * Create completion items for NLP files
 */
function createCompletionItems(): vscode.CompletionItem[] {
    const completions: vscode.CompletionItem[] = [];

    RESOURCE_TYPES.forEach(resource => {
        const item = new vscode.CompletionItem(resource, vscode.CompletionItemKind.Class);
        item.detail = 'Cloud Resource Type';
        item.documentation = `Create a ${resource} resource`;
        completions.push(item);
    });

    PROVIDERS.forEach(provider => {
        const item = new vscode.CompletionItem(provider, vscode.CompletionItemKind.Module);
        item.detail = 'Cloud Provider';
        completions.push(item);
    });

    ATTRIBUTES.forEach(attr => {
        const item = new vscode.CompletionItem(attr, vscode.CompletionItemKind.Property);
        item.detail = 'Resource Attribute';
        completions.push(item);
    });

    KEYWORDS.forEach(keyword => {
        const item = new vscode.CompletionItem(keyword, vscode.CompletionItemKind.Keyword);
        item.detail = 'Keyword';
        completions.push(item);
    });

    return completions;
}

/**
 * Validate NLP document for common issues
 */
function validateNLPDocument(document: vscode.TextDocument): vscode.Diagnostic[] {
    const diagnostics: vscode.Diagnostic[] = [];
    const text = document.getText();
    const lines = text.split('\n');

    lines.forEach((line, index) => {
        const lineNumber = index;
        const trimmedLine = line.trim().toLowerCase();

        // Check for invalid resource references
        if (trimmedLine.includes('subnet:') || trimmedLine.includes('security group:')) {
            const match = trimmedLine.match(/(subnet|security group):\s*([^\s,]+)/);
            if (match && match[2]) {
                const refName = match[2];
                const linesBefore = lines.slice(0, index).join('\n').toLowerCase();
                const refIndex = line.toLowerCase().indexOf(match[2].toLowerCase());
                if (refIndex >= 0 && !linesBefore.includes(refName.toLowerCase()) && !refName.startsWith('$')) {
                    const range = new vscode.Range(
                        lineNumber,
                        refIndex,
                        lineNumber,
                        refIndex + match[2].length
                    );
                    diagnostics.push({
                        range,
                        severity: vscode.DiagnosticSeverity.Warning,
                        message: `Reference "${refName}" may not be defined`,
                        source: 'nlp'
                    });
                }
            }
        }

        // Check for missing required attributes (light hint)
        if (trimmedLine.includes('create') && trimmedLine.includes('ec2')) {
            if (!trimmedLine.includes('name') && !trimmedLine.includes('subnet')) {
                const range = new vscode.Range(lineNumber, 0, lineNumber, line.length);
                diagnostics.push({
                    range,
                    severity: vscode.DiagnosticSeverity.Information,
                    message: 'Consider specifying name and subnet for EC2 instance',
                    source: 'nlp'
                });
            }
        }
    });

    return diagnostics;
}

/**
 * Global error handler
 */
function handleError(title: string, error: any) {
    log(`${title}:`, error);
    const errorMessage = error?.message || String(error);
    statusBarManager.showError(errorMessage);
    vscode.window.showErrorMessage(`${title}: ${errorMessage}`, 'Show Details').then(action => {
        if (action === 'Show Details') {
            javaBackend.showOutput();
        }
    });
}

/**
 * Generate infrastructure from JSON input (command palette)
 */
async function generateFromJson() {
    try {
        log('Starting JSON generation from user input');

        const jsonInput = await vscode.window.showInputBox({
            prompt: 'Enter JSON infrastructure definition',
            placeHolder: '{"provider": "AWS", "resources": [...]}',
            validateInput: (value) => {
                try {
                    JSON.parse(value);
                    return null;
                } catch {
                    return 'Invalid JSON format';
                }
            }
        });

        if (!jsonInput) {
            log('JSON input cancelled by user');
            return;
        }

        const jsonData = JSON.parse(jsonInput);
        log('JSON parsed successfully');

        const outputDir = await vscode.window.showOpenDialog({
            canSelectFiles: false,
            canSelectFolders: true,
            canSelectMany: false,
            openLabel: 'Select Output Directory'
        });

        if (!outputDir || outputDir.length === 0) {
            log('Output directory selection cancelled');
            return;
        }

        await executeGeneration(jsonData, outputDir[0].fsPath);
    } catch (error: any) {
        handleError('JSON Generation Error', error);
    }
}

/**
 * Execute the Java generation process
 */
async function executeGeneration(jsonData: any, outputDir: string, sourceFilePath?: string) {
    log('Starting generation', { outputDir, jsonData });

    if (!jsonData || typeof jsonData !== 'object') {
        throw new Error('Invalid JSON data: must be a valid object');
    }
    if (!outputDir || typeof outputDir !== 'string') {
        throw new Error('Invalid output directory: must be a non-empty string');
    }

    statusBarManager.showGenerating();

    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: "Generating infrastructure",
        cancellable: false
    }, async (progress) => {
        progress.report({ increment: 0, message: 'Preparing...' });

        // Ensure output dir exists
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        try {
            progress.report({ increment: 30, message: 'Calling Java backend...' });

            const result = await javaBackend.generateInfrastructure({
                inputJson: jsonData,
                outputDir,
                terraformFileName: 'infrastructure.tf'
            });

            progress.report({ increment: 80, message: 'Processing results...' });
            log('Generation result', result);

            if (result.success) {
                statusBarManager.showSuccess(result.provider, result.resourceCount);
            } else {
                statusBarManager.showError(result.error);
            }

            if (result.success) {
                progress.report({ increment: 100, message: 'Complete!' });

                let message = 'Infrastructure generated successfully!';
                if (result.provider) message += `\nProvider: ${result.provider}`;
                if (result.resourceCount !== undefined) message += `\nResources: ${result.resourceCount}`;

                const action = await vscode.window.showInformationMessage(
                    message,
                    'Open Terraform File',
                    'Open Output'
                );

                if (action === 'Open Terraform File' && result.terraformFile) {
                    const doc = await vscode.workspace.openTextDocument(result.terraformFile);
                    await vscode.window.showTextDocument(doc);
                } else if (action === 'Open Output') {
                    javaBackend.showOutput();
                }

                if (result.warnings && result.warnings.length > 0) {
                    vscode.window.showWarningMessage(
                        `Generation completed with ${result.warnings.length} warning(s). Check output for details.`
                    );
                }
            } else {
                const errorMessage = result.error || 'Unknown error occurred';
                vscode.window.showErrorMessage(
                    `Generation failed: ${errorMessage}`,
                    'Show Details'
                ).then(action => {
                    if (action === 'Show Details') {
                        javaBackend.showOutput();
                    }
                });
            }
        } catch (error: any) {
            log('Generation error', error);
            statusBarManager.showError(error.message);

            const errorMessage = error.message || 'Unknown error occurred';
            vscode.window.showErrorMessage(
                `Error: ${errorMessage}`,
                'Show Details'
            ).then(action => {
                if (action === 'Show Details') {
                    javaBackend.showOutput();
                }
            });

            throw error;
        }
    });
}

/**
 * Generate infrastructure from NLP file
 */
async function generateFromNLPFile(filePath: string) {
    // Use the same output channel name that JavaBackend uses (VS Code will reuse the instance)
    const outputChannel = vscode.window.createOutputChannel('CloudInfraGen');
    
    try {
        log('Starting NLP file generation', { filePath });

        // Clear and show output channel with banner
        outputChannel.clear();
        outputChannel.appendLine('=== CloudInfraGen: Generate from NLP ===');
        outputChannel.appendLine(`File: ${filePath}`);
        outputChannel.appendLine('');

        if (!filePath || typeof filePath !== 'string') {
            throw new Error('Invalid file path: path must be a non-empty string');
        }
        if (!fs.existsSync(filePath)) {
            throw new Error(`File not found: ${filePath}`);
        }

        const nlpContent = fs.readFileSync(filePath, 'utf8');
        log('NLP file read successfully', { size: nlpContent.length });
        outputChannel.appendLine(`File size: ${nlpContent.length} characters`);
        outputChannel.appendLine('');

        // Try JSON first (backward compatibility)
        let jsonData: any;
        let isJsonFile = false;

        try {
            jsonData = JSON.parse(nlpContent);
            // Validate it has the required structure
            if (jsonData && typeof jsonData === 'object' && jsonData.provider && Array.isArray(jsonData.resources)) {
                log('Content parsed as JSON');
                isJsonFile = true;
                outputChannel.appendLine('✓ Detected JSON format (backward compatibility)');
            } else {
                throw new Error('Not valid infrastructure JSON');
            }
        } catch {
            log('Content is not JSON, calling LLM service');
            outputChannel.appendLine('→ Content is not JSON, calling LLM service...');

            // Get configuration
            const config = vscode.workspace.getConfiguration('cloudinfragen');
            const llmUrl = config.get<string>('llmUrl', 'http://127.0.0.1:8000');
            const llmTimeoutMs = config.get<number>('llmTimeoutMs', 15000);

            log('Calling LLM service', { llmUrl, llmTimeoutMs });
            outputChannel.appendLine(`LLM URL: ${llmUrl}`);
            outputChannel.appendLine(`Timeout: ${llmTimeoutMs}ms`);
            outputChannel.appendLine('');

            // Call LLM service to generate JSON
            try {
                jsonData = await generateInfraJsonFromNlp(nlpContent, llmUrl, llmTimeoutMs);
                log('LLM service returned JSON', { hasProvider: !!jsonData.provider, resourceCount: jsonData.resources?.length || 0 });
                outputChannel.appendLine('✓ LLM service responded successfully');
                outputChannel.appendLine(`  Provider: ${jsonData.provider || 'unknown'}`);
                outputChannel.appendLine(`  Resources: ${jsonData.resources?.length || 0}`);
                outputChannel.appendLine('');
            } catch (llmError: any) {
                const errorMessage = llmError?.message || String(llmError);
                log('LLM service error', errorMessage);

                outputChannel.appendLine('❌ LLM Service Error');
                outputChannel.appendLine(`Error: ${errorMessage}`);
                outputChannel.appendLine(`\nLLM URL: ${llmUrl}`);
                outputChannel.appendLine(`Timeout: ${llmTimeoutMs}ms`);
                outputChannel.appendLine('\nGeneration stopped.');
                outputChannel.show(true);

                vscode.window.showErrorMessage(
                    `Failed to generate infrastructure from NLP: ${errorMessage}`,
                    'Show Details'
                ).then(action => {
                    if (action === 'Show Details') {
                        outputChannel.show(true);
                    }
                });

                return;
            }

            // Validate the JSON returned by LLM
            outputChannel.appendLine('→ Validating JSON structure...');
            const validationResult = validateInfraJson(jsonData);

            if (!validationResult.valid) {
                log('JSON validation failed', validationResult.errors);

                outputChannel.appendLine('❌ Validation: FAILED');
                outputChannel.appendLine(`\nErrors (${validationResult.errors.length}):`);
                validationResult.errors.forEach((err, idx) => {
                    outputChannel.appendLine(`  ${idx + 1}. ${err}`);
                });
                if (validationResult.warnings.length > 0) {
                    outputChannel.appendLine(`\nWarnings (${validationResult.warnings.length}):`);
                    validationResult.warnings.forEach((warn, idx) => {
                        outputChannel.appendLine(`  ${idx + 1}. ${warn}`);
                    });
                }
                outputChannel.appendLine('\nGeneration stopped.');
                outputChannel.show(true);

                const errorMessages = validationResult.errors
                    .slice(0, 5)
                    .map(e => `❌ ${e}`)
                    .join('\n');

                const moreErrors = validationResult.errors.length > 5
                    ? `\n... and ${validationResult.errors.length - 5} more errors`
                    : '';

                vscode.window.showErrorMessage(
                    `Invalid infrastructure JSON returned by LLM (${validationResult.errors.length} error(s)):\n\n${errorMessages}${moreErrors}`,
                    'Show Details'
                ).then(action => {
                    if (action === 'Show Details') {
                        outputChannel.show(true);
                    }
                });

                return;
            }

            // Use normalized data from validation
            if (validationResult.normalized) {
                jsonData = validationResult.normalized;
            }

            outputChannel.appendLine('✓ Validation: OK');
            if (validationResult.warnings.length > 0) {
                outputChannel.appendLine(`⚠️  Warnings: ${validationResult.warnings.length}`);
                validationResult.warnings.forEach((warn, idx) => {
                    outputChannel.appendLine(`  ${idx + 1}. ${warn}`);
                });
            }
            outputChannel.appendLine('');

            log('JSON validated successfully', { warnings: validationResult.warnings.length });
        }

        // Ensure jsonData is valid (should be after validation or JSON parse)
        if (!jsonData || typeof jsonData !== 'object') {
            throw new Error('Invalid parsed data: must be a valid object');
        }
        if (!jsonData.resources || !Array.isArray(jsonData.resources)) {
            throw new Error('Invalid parsed data: resources must be an array');
        }

        const outputDir = path.dirname(filePath);
        if (!outputDir) {
            throw new Error('Could not determine output directory from file path');
        }

        outputChannel.appendLine('→ Calling Java backend...');
        outputChannel.appendLine(`Output directory: ${outputDir}`);
        outputChannel.appendLine('');

        // Call Java backend with validated JSON
        await executeGeneration(jsonData, outputDir, filePath);

        outputChannel.appendLine('✓ Java backend: OK');
        outputChannel.appendLine(`Terraform output path: ${path.join(outputDir, 'infrastructure.tf')}`);
        outputChannel.show(true);
    } catch (error: any) {
        const errorMessage = error?.message || String(error);
        outputChannel.appendLine(`❌ Java backend: FAILED`);
        outputChannel.appendLine(`Error: ${errorMessage}`);
        outputChannel.appendLine('\nGeneration stopped.');
        outputChannel.show(true);
        handleError('NLP Generation Error', error);
    }
}
