import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { exec, ExecOptions } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Result of Java backend execution
 */
export interface JavaBackendResult {
    success: boolean;
    terraformFile?: string;
    modelFile?: string;
    output?: string;
    error?: string;
    provider?: string;
    resourceCount?: number;
    warnings?: string[];
}

/**
 * Options for executing Java backend
 */
export interface JavaBackendOptions {
    inputJson: any;
    outputDir: string;
    generateModel?: boolean;
    modelFileName?: string;
    terraformFileName?: string;
}

/**
 * Java Backend Integration Manager
 */
export class JavaBackend {
    private outputChannel: vscode.OutputChannel;
    private config: vscode.WorkspaceConfiguration;
    private cachedProjectPath: string | undefined;

    constructor() {
        this.outputChannel = vscode.window.createOutputChannel('CloudInfraGen');
        this.config = vscode.workspace.getConfiguration('cloudinfragen');
    }

    /**
     * Resolve the Java project path automatically
     * Tries multiple strategies to find the cloudinfragen directory containing pom.xml
     */
    private resolveProjectPath(): string {
        // Return cached path if available
        if (this.cachedProjectPath && fs.existsSync(path.join(this.cachedProjectPath, 'pom.xml'))) {
            return this.cachedProjectPath;
        }

        const projectPath = this.config.get<string>('projectPath', '${workspaceFolder}/..');
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd();
        let resolvedProjectPath = projectPath.replace('${workspaceFolder}', workspaceFolder);
        
        // If relative path, resolve it
        if (!path.isAbsolute(resolvedProjectPath)) {
            resolvedProjectPath = path.resolve(workspaceFolder, resolvedProjectPath);
        }

        // Check if pom.xml exists at configured path
        const pomPath = path.join(resolvedProjectPath, 'pom.xml');
        if (fs.existsSync(pomPath)) {
            this.cachedProjectPath = resolvedProjectPath;
            return resolvedProjectPath;
        }

        // Strategy 1: Check parent directory (if we're in vscode-extension)
        const parentPath = path.resolve(resolvedProjectPath, '..');
        const parentPomPath = path.join(parentPath, 'pom.xml');
        if (fs.existsSync(parentPomPath)) {
            this.outputChannel.appendLine(`[Auto-detect] Found pom.xml in parent: ${parentPath}`);
            this.cachedProjectPath = parentPath;
            return parentPath;
        }

        // Strategy 2: If workspace contains "vscode-extension", go up one level
        if (workspaceFolder.includes('vscode-extension')) {
            const cloudinfragenPath = path.resolve(workspaceFolder, '..');
            const cloudinfragenPomPath = path.join(cloudinfragenPath, 'pom.xml');
            if (fs.existsSync(cloudinfragenPomPath)) {
                this.outputChannel.appendLine(`[Auto-detect] Found pom.xml in cloudinfragen: ${cloudinfragenPath}`);
                this.cachedProjectPath = cloudinfragenPath;
                return cloudinfragenPath;
            }
        }

        // Strategy 3: Search upwards from current directory for pom.xml
        let currentDir = workspaceFolder;
        for (let i = 0; i < 5; i++) { // Max 5 levels up
            const testPomPath = path.join(currentDir, 'pom.xml');
            if (fs.existsSync(testPomPath)) {
                // Verify it's the cloudinfragen pom.xml (contains cloudinfragen artifactId)
                try {
                    const pomContent = fs.readFileSync(testPomPath, 'utf8');
                    if (pomContent.includes('cloudinfragen') || pomContent.includes('CloudInfraGen')) {
                        this.outputChannel.appendLine(`[Auto-detect] Found pom.xml by searching upwards: ${currentDir}`);
                        this.cachedProjectPath = currentDir;
                        return currentDir;
                    }
                } catch (e) {
                    // Continue searching
                }
            }
            const parentDir = path.resolve(currentDir, '..');
            if (parentDir === currentDir) break; // Reached filesystem root
            currentDir = parentDir;
        }

        // If nothing found, return the configured path (will throw error later)
        return resolvedProjectPath;
    }

    /**
     * Execute Maven command to run Java backend
     */
    async executeMavenCommand(
        projectPath: string,
        mainClass: string,
        args: string[],
        options?: ExecOptions
    ): Promise<{ stdout: string; stderr: string }> {
        const mavenPath = this.config.get<string>('mavenPath', 'mvn');
        const javaPath = this.config.get<string>('javaPath', 'java');

        // Build Maven exec command
        const execArgs = `"${args.map(a => a.replace(/\\/g, '\\\\')).join(' ')}"`;
        const mavenCommand = `${mavenPath} exec:java -Dexec.mainClass=${mainClass} -Dexec.args=${execArgs}`;
        // Log command
        this.outputChannel.appendLine(`[Maven] Executing: ${mavenCommand}`);
        this.outputChannel.appendLine(`[Maven] Working directory: ${projectPath}`);
        this.outputChannel.appendLine('');

        const execOptions: ExecOptions = {
            cwd: projectPath,
            maxBuffer: 10 * 1024 * 1024, // 10MB buffer
            env: {
                ...process.env,
                JAVA_HOME: process.env.JAVA_HOME || '',
                PATH: process.env.PATH || ''
            },
            ...options
        };

        try {
            const result = await execAsync(mavenCommand, execOptions);
            // Convert Buffer to string if necessary
            const stdoutStr: string = typeof result.stdout === 'string' ? result.stdout : result.stdout.toString();
            const stderrStr: string = typeof result.stderr === 'string' ? result.stderr : result.stderr.toString();
            return { stdout: stdoutStr, stderr: stderrStr };
        } catch (error: any) {
            // Maven may write to stderr even on success, so check exit code
            // Also, Maven exec:java may return non-zero on some warnings but still succeed
            if (error.code === 0) {
                const stdoutStr = typeof error.stdout === 'string' ? error.stdout : (error.stdout?.toString() || '');
                const stderrStr = typeof error.stderr === 'string' ? error.stderr : (error.stderr?.toString() || '');
                return { stdout: stdoutStr, stderr: stderrStr };
            }
            
            // Check if output contains success indicators despite error code
            const stdoutStr = typeof error.stdout === 'string' ? error.stdout : (error.stdout?.toString() || '');
            const stderrStr = typeof error.stderr === 'string' ? error.stderr : (error.stderr?.toString() || '');
            const combinedOutput = stdoutStr + '\n' + stderrStr;
            if (combinedOutput.includes('✓') || 
                combinedOutput.includes('success') || 
                combinedOutput.includes('succès') ||
                combinedOutput.includes('Génération terminée')) {
                // Likely a false positive, return the output
                return { stdout: stdoutStr, stderr: stderrStr };
            }
            
            throw error;
        }
    }

    /**
     * Parse Java backend output to extract information
     */
    parseJavaOutput(output: string): {
        provider?: string;
        resourceCount?: number;
        warnings: string[];
        errors: string[];
        success: boolean;
    } {
        const result = {
            provider: undefined as string | undefined,
            resourceCount: undefined as number | undefined,
            warnings: [] as string[],
            errors: [] as string[],
            success: false
        };

        const lines = output.split('\n');

        // Extract provider
        const providerMatch = output.match(/Provider:\s*(\w+)/i);
        if (providerMatch) {
            result.provider = providerMatch[1];
        }

        // Extract resource count
        const resourceMatch = output.match(/Ressources?:\s*(\d+)|Resources?:\s*(\d+)/i);
        if (resourceMatch) {
            result.resourceCount = parseInt(resourceMatch[1] || resourceMatch[2] || '0', 10);
        }

        // Extract success indicators
        if (output.includes('✓') || 
            output.includes('success') || 
            output.includes('succès') ||
            output.includes('Génération terminée') ||
            output.includes('Generation completed')) {
            result.success = true;
        }

        // Extract errors (excluding harmless EMF thread interruptions)
        if (output.includes('❌') || output.includes('Erreur:') || output.includes('Error:')) {
            const errorLines = lines.filter(line => 
                (line.includes('❌') || 
                line.includes('Erreur:') || 
                line.includes('Error:') ||
                line.includes('Exception') ||
                line.includes('at '))
                && !line.includes('InterruptedException')  // Exclude harmless EMF cleanup exceptions
                && !line.includes('ReferenceQueue')        // Exclude EMF internal thread cleanup
                && !line.includes('ReferenceClearingQueuePollingThread')
            );
            result.errors.push(...errorLines);
        }

        // Extract warnings
        if (output.includes('⚠️') || output.includes('Warning:')) {
            const warningLines = lines.filter(line => 
                line.includes('⚠️') || 
                line.includes('Warning:')
            );
            result.warnings.push(...warningLines);
        }

        return result;
    }

    /**
     * Generate infrastructure using Java backend
     */
    async generateInfrastructure(options: JavaBackendOptions): Promise<JavaBackendResult> {
        const { inputJson, outputDir, generateModel = false, modelFileName = 'model.xmi', terraformFileName = 'infrastructure.tf' } = options;

        // Validate required parameters
        if (!outputDir || typeof outputDir !== 'string') {
            throw new Error('Invalid output directory: must be a non-empty string path');
        }
        
        if (!inputJson) {
            throw new Error('Invalid input JSON: input data is required');
        }

        // Resolve project path using automatic detection
        const resolvedProjectPath = this.resolveProjectPath();

        // Final verification
        const finalPomPath = path.join(resolvedProjectPath, 'pom.xml');
        if (!fs.existsSync(finalPomPath)) {
            throw new Error(`pom.xml not found in resolved project path: ${resolvedProjectPath}\n\nPlease configure 'cloudinfragen.projectPath' in VS Code settings to point to the cloudinfragen directory containing pom.xml.`);
        }

        this.outputChannel.appendLine(`[Project] Using Java project path: ${resolvedProjectPath}`);

        // Create temporary input JSON file
        const tempJsonFile = path.join(outputDir, 'temp-input.json');
        fs.writeFileSync(tempJsonFile, JSON.stringify(inputJson, null, 2));
        this.outputChannel.appendLine(`[Input] Created temporary JSON file: ${tempJsonFile}`);

        // Prepare output files
        const outputTfFile = path.join(outputDir, terraformFileName);
        const outputModelFile = generateModel ? path.join(outputDir, modelFileName) : undefined;

        try {
            // Execute Maven command
            this.outputChannel.appendLine('[Backend] Starting infrastructure generation...');
            this.outputChannel.show(true);

            const { stdout, stderr } = await this.executeMavenCommand(
                resolvedProjectPath,
                'generator.JsonFileDemo',
                [tempJsonFile, outputTfFile]
            );

            // Log output
            this.outputChannel.appendLine('[Backend] Output:');
            this.outputChannel.appendLine(stdout);
            if (stderr && !stderr.includes('WARNING')) {
                this.outputChannel.appendLine('[Backend] Errors/Warnings:');
                this.outputChannel.appendLine(stderr);
            }

            // Parse output
            const parsed = this.parseJavaOutput(stdout + '\n' + stderr);

            // Check if output files were created
            const tfExists = fs.existsSync(outputTfFile);
            const modelExists = outputModelFile ? fs.existsSync(outputModelFile) : false;

            // Build result
            const result: JavaBackendResult = {
                success: parsed.success && tfExists,
                terraformFile: tfExists ? outputTfFile : undefined,
                modelFile: modelExists ? outputModelFile : undefined,
                output: stdout,
                provider: parsed.provider,
                resourceCount: parsed.resourceCount,
                warnings: parsed.warnings.length > 0 ? parsed.warnings : undefined
            };

            // Handle errors
            if (parsed.errors.length > 0) {
                result.error = parsed.errors.join('\n');
                result.success = false;
            }

            if (!tfExists) {
                result.error = (result.error || '') + '\nTerraform file was not generated.';
                result.success = false;
            }

            // Clean up temporary file
            if (fs.existsSync(tempJsonFile)) {
                fs.unlinkSync(tempJsonFile);
                this.outputChannel.appendLine(`[Cleanup] Removed temporary file: ${tempJsonFile}`);
            }

            return result;

        } catch (error: any) {
            // Clean up temporary file on error
            if (fs.existsSync(tempJsonFile)) {
                try {
                    fs.unlinkSync(tempJsonFile);
                } catch (e) {
                    // Ignore cleanup errors
                }
            }

            // Parse error message
            let errorMessage = 'Unknown error occurred';
            if (error.message) {
                errorMessage = error.message;
            } else if (error.stderr) {
                errorMessage = error.stderr;
            } else if (typeof error === 'string') {
                errorMessage = error;
            }

            // Extract Java stack trace if present
            if (error.stdout || error.stderr) {
                const output = (error.stdout || '') + '\n' + (error.stderr || '');
                const parsed = this.parseJavaOutput(output);
                
                if (parsed.errors.length > 0) {
                    errorMessage = parsed.errors.join('\n');
                }
            }

            this.outputChannel.appendLine(`[Error] ${errorMessage}`);
            if (error.stack) {
                this.outputChannel.appendLine(`[Stack] ${error.stack}`);
            }

            return {
                success: false,
                error: errorMessage,
                output: error.stdout || error.stderr || ''
            };
        }
    }

    /**
     * Validate Java/Maven setup
     */
    async validateSetup(): Promise<{ valid: boolean; errors: string[] }> {
        const errors: string[] = [];
        const mavenPath = this.config.get<string>('mavenPath', 'mvn');
        const javaPath = this.config.get<string>('javaPath', 'java');
        const projectPath = this.config.get<string>('projectPath', '${workspaceFolder}/..');

        this.outputChannel.appendLine('=== Validating CloudInfraGen Setup ===\n');

        // Check Maven
        this.outputChannel.appendLine('1. Checking Maven...');
        try {
            const { stdout } = await execAsync(`${mavenPath} --version`, { timeout: 5000 });
            const stdoutStr = String(stdout || '');
            if (!stdoutStr.includes('Apache Maven')) {
                errors.push('❌ Maven version check failed');
                this.outputChannel.appendLine('   ❌ Maven version check failed');
            } else {
                const versionMatch = stdoutStr.match(/Apache Maven ([\d.]+)/);
                const version = versionMatch ? versionMatch[1] : 'unknown';
                this.outputChannel.appendLine(`   ✓ Maven ${version} found`);
            }
        } catch (error: any) {
            const errorMsg = `Maven not found or not accessible: ${mavenPath}`;
            errors.push(`❌ ${errorMsg}`);
            this.outputChannel.appendLine(`   ❌ ${errorMsg}`);
            this.outputChannel.appendLine('      Make sure Maven is installed and in your PATH');
        }

        // Check Java
        this.outputChannel.appendLine('\n2. Checking Java...');
        try {
            const { stdout, stderr } = await execAsync(`${javaPath} -version`, { timeout: 5000 });
            const output = String(stdout || '') + String(stderr || '');
            if (!output.includes('version')) {
                errors.push('❌ Java version check failed');
                this.outputChannel.appendLine('   ❌ Java version check failed');
            } else {
                const versionMatch = output.match(/version "([^"]+)"/);
                const version = versionMatch ? versionMatch[1] : 'unknown';
                this.outputChannel.appendLine(`   ✓ Java ${version} found`);
            }
        } catch (error: any) {
            const errorMsg = `Java not found or not accessible: ${javaPath}`;
            errors.push(`❌ ${errorMsg}`);
            this.outputChannel.appendLine(`   ❌ ${errorMsg}`);
            this.outputChannel.appendLine('      Make sure Java is installed and in your PATH');
        }

        // Check project path using automatic resolution
        this.outputChannel.appendLine('\n3. Checking project path...');
        this.outputChannel.appendLine(`   Configured path setting: ${projectPath}`);
        
        try {
            const resolvedProjectPath = this.resolveProjectPath();
            this.outputChannel.appendLine(`   ✓ Project directory found: ${resolvedProjectPath}`);
            
            const finalPomPath = path.join(resolvedProjectPath, 'pom.xml');
            if (fs.existsSync(finalPomPath)) {
                this.outputChannel.appendLine(`   ✓ pom.xml found`);
            } else {
                const errorMsg = `pom.xml verification failed in: ${resolvedProjectPath}`;
                errors.push(`❌ ${errorMsg}`);
                this.outputChannel.appendLine(`   ❌ ${errorMsg}`);
            }
        } catch (error: any) {
            const errorMsg = error.message || 'Failed to resolve project path';
            errors.push(`❌ ${errorMsg}`);
            this.outputChannel.appendLine(`   ❌ ${errorMsg}`);
            this.outputChannel.appendLine(`   Please configure 'cloudinfragen.projectPath' in VS Code settings.`);
        }

        this.outputChannel.appendLine('\n=== Validation Result ===');
        if (errors.length === 0) {
            this.outputChannel.appendLine('✓ All checks passed! Setup is valid.\n');
        } else {
            this.outputChannel.appendLine(`❌ ${errors.length} issue(s) found:\n`);
            errors.forEach(err => this.outputChannel.appendLine(`  ${err}`));
            this.outputChannel.appendLine('\nPlease resolve the above issues and try again.');
        }

        return {
            valid: errors.length === 0,
            errors: errors.map(e => e.replace(/^❌\s*/, '')) // Clean up emoji for returned errors
        };
    }

    /**
     * Show output channel
     */
    showOutput(): void {
        this.outputChannel.show(true);
    }

    /**
     * Clear output channel
     */
    clearOutput(): void {
        this.outputChannel.clear();
    }
}

