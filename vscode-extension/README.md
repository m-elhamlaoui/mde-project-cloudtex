# 🎨 Extension VS Code CloudInfraGen - Interface Utilisateur

**L'interface moderne qui transforme vos idées d'infrastructure en code Terraform réel**

[![VS Code](https://img.shields.io/badge/VS%20Code-1.74.0+-green?style=flat-square)](https://code.visualstudio.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.9+-blue?style=flat-square)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

## 🌟 Vue d'ensemble

L'extension VS Code CloudInfraGen est **l'interface utilisateur moderne** qui rend l'ingénierie MDE (Model-Driven Engineering) accessible à tous les développeurs. Elle transforme l'expérience de conception d'infrastructure cloud :

### 🎯 De l'idée au déploiement en quelques clics

```
🗣️ Idée en langage naturel
    ↓
✏️ Éditeur intelligent (.nlp)
    ↓
🤖 IA/Validation temps réel
    ↓
🏗️ Modèle EMF généré
    ↓
🔧 Code Terraform déployable
    ↓
☁️ Infrastructure cloud opérationnelle
```

### 🎨 Fonctionnalités phares

- **🧠 Éditeur intelligent** : Syntax highlighting, autocomplétion, validation en temps réel
- **📊 Split view** : Visualisation côte-à-côte NLP ↔ Terraform
- **⚡ CodeLens interactif** : Boutons "Générer Terraform" directement dans l'éditeur
- **🔍 Diagnostics avancés** : Validation intelligente avec suggestions contextuelles
- **📚 Snippets prédéfinis** : Templates pour architectures communes (3-tier, serverless, etc.)

## 📁 Architecture de l'extension

### Vue d'ensemble des composants

```
vscode-extension/
├── 📁 src/                    # Code source TypeScript
├── 📁 syntaxes/              # Grammaire et highlighting
├── 📁 snippets/              # Templates prédéfinis
├── 📁 examples/              # Exemples d'utilisation
├── 📁 media/                 # Ressources web (CSS/JS)
├── 📄 package.json           # Manifest de l'extension
├── 📄 tsconfig.json          # Configuration TypeScript
└── 📄 language-configuration.json  # Configuration du langage NLP
```

## 🔍 Analyse détaillée des fichiers

### 📁 Dossier `src/` - Cœur de l'extension

#### 🤖 `extension.ts` - Le cerveau de l'extension

**Responsabilités principales :**
- Point d'entrée unique de l'extension VS Code
- Enregistrement de tous les providers et commandes
- Gestion du cycle de vie (activation/désactivation)
- Orchestration des différents composants

**Architecture interne :**
```typescript
export function activate(context: vscode.ExtensionContext) {
    // 1. Enregistrement du langage .nlp
    registerLanguageProvider();

    // 2. CodeLens pour les boutons interactifs
    registerCodeLensProvider();

    // 3. Commandes disponibles dans la palette
    registerCommands();

    // 4. Webviews pour l'interface utilisateur
    registerWebviewProviders();

    // 5. Barre d'état pour le feedback temps réel
    registerStatusBar();
}
```

**Commandes enregistrées :**
- `cloudinfragen.generate` - Génération depuis JSON
- `cloudinfragen.generateFromNLP` - Génération depuis fichier .nlp
- `cloudinfragen.openSplitView` - Vue fractionnée
- `cloudinfragen.validateSetup` - Validation de l'environnement

#### 🔧 `javaBackend.ts` - Pont vers le backend Java

**Rôle critique :** Intégration transparente avec le projet Java CloudInfraGen.

**Fonctionnalités :**
```typescript
class JavaBackend {
    // Exécution de commandes Maven
    async runMavenCommand(command: string, cwd: string): Promise<string>

    // Compilation du projet Java
    async compileProject(): Promise<boolean>

    // Génération via les classes Java
    async generateInfrastructure(input: string): Promise<GenerationResult>

    // Validation de l'environnement
    async validateEnvironment(): Promise<ValidationResult>
}
```

**Gestion d'erreurs :**
- Détection de Java/Maven manquants
- Validation des chemins de projet
- Parsing des erreurs Java avec messages utilisateur-friendly

#### 👁️ `codeLensProvider.ts` - Boutons interactifs

**Implémentation des CodeLens :** Boutons "▶️ Generate Terraform" et "📊 Open Split View".

**Logique :**
```typescript
class CodeLensProvider implements vscode.CodeLensProvider {
    provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
        // Pour les fichiers .nlp uniquement
        if (!document.fileName.endsWith('.nlp')) return [];

        return [
            // Bouton génération
            new vscode.CodeLens(
                new vscode.Range(0, 0, 0, 0),
                {
                    title: "▶️ Generate Terraform",
                    command: "cloudinfragen.generateFromNLP",
                    arguments: [document.uri]
                }
            ),
            // Bouton split view
            new vscode.CodeLens(
                new vscode.Range(0, 0, 0, 0),
                {
                    title: "📊 Open Split View",
                    command: "cloudinfragen.openSplitView",
                    arguments: [document.uri]
                }
            )
        ];
    }
}
```

#### 🎨 `splitViewProvider.ts` - Vue fractionnée

**Interface révolutionnaire :** Affiche le NLP et le Terraform généré côte à côte.

**Composants :**
- **Panel gauche** : Éditeur NLP en lecture seule
- **Panel droit** : Terraform généré avec boutons d'action
- **Barre d'outils** : Copier, sauvegarder, déployer

**Communication inter-panels :**
```typescript
class SplitViewProvider implements vscode.WebviewViewProvider {
    // Synchronisation du scroll
    syncScroll(leftLine: number, rightLine: number)

    // Mise à jour temps réel
    updateContent(nlpContent: string, tfContent: string)

    // Gestion des erreurs
    showError(error: GenerationError)
}
```

#### 📊 `statusBar.ts` - Feedback temps réel

**Barre d'état interactive** qui informe l'utilisateur de l'état du système.

**États affichés :**
```typescript
enum StatusBarState {
    READY = "☁️ CloudInfraGen",           // Extension prête
    GENERATING = "🔄 Generating...",      // Génération en cours
    SUCCESS = "✅ Generated (5 resources)", // Succès avec métriques
    ERROR = "❌ Generation failed"        // Erreur avec tooltip
}
```

**Informations affichées :**
- Nombre de ressources générées
- Provider utilisé (AWS/Azure/GCP)
- Temps de génération
- Erreurs éventuelles

#### 🌐 `webviewProvider.ts` - Prévisualisation interactive

**Interface web avancée** pour la prévisualisation de l'infrastructure.

**Fonctionnalités :**
- **Diagramme visuel** : Représentation graphique de l'architecture
- **Détails des ressources** : Propriétés, dépendances, coûts estimés
- **Validation visuelle** : Indicateurs de conformité et d'erreurs
- **Actions contextuelles** : Éditer, dupliquer, supprimer des ressources

**Technologies utilisées :**
- HTML5 Canvas pour les diagrammes
- CSS3 pour l'interface moderne
- JavaScript ES6+ pour l'interactivité

#### 🔍 `nlpParser.ts` - Intelligence artificielle du langage

**Parser NLP avancé** qui comprend le langage naturel pour décrire l'infrastructure.

**Capacités :**
```typescript
class NLPParser {
    // Analyse sémantique
    parseNaturalLanguage(text: string): ParsedInfrastructure

    // Reconnaissance de patterns
    extractResources(description: string): Resource[]

    // Résolution d'ambiguïtés
    resolveAmbiguities(tokens: Token[]): ResolvedTokens

    // Génération JSON structuré
    toStructuredJSON(parsed: ParsedInfrastructure): string
}
```

**Patterns reconnus :**
- "Créer un serveur web haute disponibilité"
- "Déployer une base de données MySQL en multi-AZ"
- "Configurer un VPC avec 2 subnets publics"

#### 🛡️ `validator.ts` - Validation temps réel

**Validateur intégré** qui vérifie la syntaxe et la sémantique en temps réel.

**Types de validation :**
- **Syntaxique** : Grammaire du langage NLP
- **Sémantique** : Cohérence des références
- **Structurelle** : Hiérarchie et dépendances
- **Best practices** : Recommandations d'amélioration

### 📁 Dossier `syntaxes/` - Coloration syntaxique

#### 🎨 `nlp.tmLanguage.json` - Grammaire TextMate

**Définition complète de la grammaire** pour les fichiers `.nlp`.

**Patterns définis :**
```json
{
  "patterns": [
    {
      "name": "keyword.control.nlp",
      "match": "\\b(create|deploy|configure|add)\\b"
    },
    {
      "name": "entity.name.type.resource.nlp",
      "match": "\\b(VPC|EC2|RDS|S3|Lambda|Subnet)\\b"
    },
    {
      "name": "string.quoted.double.nlp",
      "begin": "\"",
      "end": "\""
    }
  ]
}
```

**Règles de highlighting :**
- **Mots-clés** : `create`, `deploy`, `configure`, `with`, `in`
- **Types de ressources** : `VPC`, `EC2`, `RDS`, `S3`, `Lambda`, etc.
- **Propriétés** : `name`, `cidr`, `region`, `size`
- **Valeurs** : Strings, nombres, booléens
- **Commentaires** : `#` et `//`

### 📁 Dossier `snippets/` - Templates prédéfinis

#### 📝 `nlp.json` - Snippets d'architecture

**Bibliothèque de templates** pour architectures courantes.

**Snippets disponibles :**

**1. Architecture 3-tier :**
```json
{
  "prefix": "3tier",
  "body": [
    "Create 3-tier architecture in ${1:us-east-1}:",
    "",
    "1. Web tier:",
    "   - Load balancer: ${2:app-lb}",
    "   - EC2 instances: ${3:web-servers} (auto-scaling)",
    "   - Security group: ${4:web-sg} (HTTP:80, HTTPS:443)",
    "",
    "2. Application tier:",
    "   - EC2 instances: ${5:app-servers}",
    "   - Security group: ${6:app-sg}",
    "",
    "3. Database tier:",
    "   - RDS database: ${7:app-db} (MySQL 8.0)",
    "   - Security group: ${8:db-sg}",
    "",
    "4. Network:",
    "   - VPC: ${9:main-vpc} (10.0.0.0/16)",
    "   - Public subnet: ${10:public-subnet} (10.0.1.0/24)",
    "   - Private subnet: ${11:private-subnet} (10.0.2.0/24)"
  ]
}
```

**2. Architecture serverless :**
```json
{
  "prefix": "serverless",
  "body": [
    "Create serverless architecture:",
    "",
    "- API Gateway: ${1:main-api}",
    "- Lambda functions: ${2:api-handler}, ${3:data-processor}",
    "- DynamoDB tables: ${4:users}, ${5:sessions}",
    "- S3 buckets: ${6:uploads}, ${7:static-assets}",
    "- CloudFront distribution: ${8:cdn}",
    "- Cognito User Pool: ${9:users-pool}"
  ]
}
```

**3. Application web simple :**
```json
{
  "prefix": "webapp",
  "body": [
    "Create web application infrastructure:",
    "",
    "- EC2 instance: ${1:web-server} (t3.medium, Ubuntu)",
    "- RDS database: ${2:app-db} (MySQL 8.0, db.t3.micro)",
    "- S3 bucket: ${3:static-files} (versioning enabled)",
    "- CloudFront: ${4:cdn} (with S3 origin)",
    "- Security groups for web and database access",
    "- VPC with public subnet in ${5:us-east-1}"
  ]
}
```

### 📁 Dossier `examples/` - Cas d'usage

#### 📄 `exemple.nlp` - Infrastructure complète

**Exemple représentatif** d'une infrastructure production-ready.

```nlp
Créer une infrastructure e-commerce complète :

1. Réseau :
   - VPC principal : ecomm-vpc (10.0.0.0/16)
   - Subnet public : web-subnet (10.0.1.0/24)
   - Subnet privé : app-subnet (10.0.2.0/24)
   - Security groups : web-sg, app-sg, db-sg

2. Compute :
   - Load balancer : ecomm-alb
   - Auto scaling group : web-asg (2-10 instances t3.medium)
   - EC2 instances : app-servers (derrière ALB)

3. Base de données :
   - RDS Aurora MySQL : ecomm-db (multi-AZ, 100GB)
   - ElastiCache Redis : ecomm-cache (cluster mode)

4. Stockage :
   - S3 bucket : ecomm-assets (CDN enabled)
   - S3 bucket : ecomm-backups (versioning, encryption)

5. Sécurité :
   - WAF : ecomm-waf (avec règles OWASP)
   - CloudTrail : audit logs
   - Config : compliance monitoring

6. Monitoring :
   - CloudWatch : métriques et alertes
   - X-Ray : tracing des requêtes

Région : us-east-1
Environnement : production
```

### 📁 Dossier `media/` - Ressources web

#### 🎨 `preview.css` - Styles de l'interface

**Feuille de styles moderne** pour les webviews.

**Design system :**
```css
/* Palette de couleurs */
:root {
  --primary: #007acc;
  --success: #28a745;
  --warning: #ffc107;
  --error: #dc3545;
  --background: #1e1e1e;
  --foreground: #cccccc;
}

/* Composants */
.resource-card {
  border: 1px solid var(--primary);
  border-radius: 8px;
  padding: 16px;
  margin: 8px;
}

.diagram-canvas {
  background: var(--background);
  border-radius: 4px;
}
```

#### ⚙️ `preview.js` - Scripts interactifs

**Logique JavaScript** pour l'interactivité des webviews.

**Fonctionnalités :**
- Zoom et pan sur les diagrammes
- Sélection et highlighting des ressources
- Tooltips avec détails des propriétés
- Drag & drop pour réorganiser
- Export d'images des diagrammes

### 📋 Fichiers de configuration

#### 📦 `package.json` - Manifest de l'extension

**Configuration complète** de l'extension VS Code.

**Sections importantes :**
```json
{
  "name": "cloudinfragen",
  "version": "1.0.0",
  "engines": {
    "vscode": "^1.74.0"
  },
  "categories": ["Other", "Snippets", "Programming Languages"],
  "activationEvents": ["onLanguage:nlp"],
  "main": "./out/extension.js",
  "contributes": {
    "languages": [{
      "id": "nlp",
      "aliases": ["NLP", "nlp"],
      "extensions": [".nlp"],
      "configuration": "./language-configuration.json"
    }],
    "grammars": [{
      "language": "nlp",
      "scopeName": "source.nlp",
      "path": "./syntaxes/nlp.tmLanguage.json"
    }],
    "snippets": [{
      "language": "nlp",
      "path": "./snippets/nlp.json"
    }],
    "commands": [
      {
        "command": "cloudinfragen.generate",
        "title": "Generate Infrastructure from JSON"
      }
    ],
    "configuration": {
      "title": "CloudInfraGen",
      "properties": {
        "cloudinfragen.javaPath": {
          "type": "string",
          "default": "java",
          "description": "Path to Java executable"
        }
      }
    }
  }
}
```

#### ⚙️ `tsconfig.json` - Configuration TypeScript

**Configuration stricte** pour la compilation TypeScript.

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2020",
    "outDir": "out",
    "lib": ["ES2020"],
    "sourceMap": true,
    "rootDir": "src",
    "strict": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "esModuleInterop": true
  }
}
```

#### 🗣️ `language-configuration.json` - Configuration du langage

**Définition du comportement** du langage NLP dans VS Code.

```json
{
  "comments": {
    "lineComment": "#",
    "blockComment": ["/*", "*/"]
  },
  "brackets": [
    ["{", "}"],
    ["[", "]"],
    ["(", ")"]
  ],
  "autoClosingPairs": [
    { "open": "{", "close": "}" },
    { "open": "[", "close": "]" },
    { "open": "(", "close": ")" },
    { "open": "\"", "close": "\"", "notIn": ["string"] }
  ],
  "surroundingPairs": [
    ["{", "}"],
    ["[", "]"],
    ["(", ")"],
    ["\"", "\""]
  ]
}
```

## 🚀 Démarrage rapide

### Installation
```bash
# 1. Cloner le projet
git clone https://github.com/m-elhamlaoui/mde-project-cloudtex.git
cd mde-project-cloudtex/vscode-extension

# 2. Installer les dépendances
npm install

# 3. Compiler
npm run compile

# 4. Tester (F5 dans VS Code)
```

### Premier usage
1. Créer un fichier `infrastructure.nlp`
2. Taper `3tier` + Tab pour un snippet
3. Cliquer sur `▶️ Generate Terraform`
4. Voir le résultat dans la split view !

## 🎯 Points forts de l'architecture

### 🔧 Modularité
Chaque fichier a une responsabilité claire et unique.

### 🔄 Extensibilité
Ajout facile de nouveaux parsers, validateurs, ou providers.

### 🎨 Interface utilisateur moderne
Design cohérent avec les standards VS Code.

### ⚡ Performance
Lazy loading, caching, et optimisation des ressources.

### 🛡️ Robustesse
Gestion d'erreur complète et validation à tous les niveaux.

---

**Cette extension transforme VS Code en un IDE spécialisé pour l'infrastructure cloud !** 🚀