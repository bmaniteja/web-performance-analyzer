// lib/analyzers/ast-analyzer.ts
import { parse } from '@babel/parser';
import traverse from '@babel/traverse';
import * as t from '@babel/types';

export interface ASTFinding {
  type: 'ast';
  pattern: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  filePath: string;
  lineNumber: number;
  description: string;
  suggestion: string;
  codeSnippet: string;
  metadata?: any;
}

export async function analyzeWithAST(
  filePath: string,
  content: string
): Promise<ASTFinding[]> {
  const findings: ASTFinding[] = [];

  try {
    const ast = parse(content, {
      sourceType: 'module',
      plugins: ['typescript', 'jsx'],
    });

    traverse(ast, {
      // 1. Detect large components (complexity)
      FunctionDeclaration(path) {
        const bodyLength = path.node.body.body.length;
        if (bodyLength > 50) {
          findings.push({
            type: 'ast',
            pattern: 'Large Component',
            severity: 'high',
            category: 'maintainability',
            filePath,
            lineNumber: path.node.loc?.start.line || 0,
            description: `Component has ${bodyLength} statements, making it hard to maintain`,
            suggestion: 'Break down into smaller components',
            codeSnippet: getCodeSnippet(content, path.node.loc?.start.line || 0),
          });
        }
      },

      // 2. Detect prop drilling (deep prop passing)
      JSXElement(path) {
        const props = path.node.openingElement.attributes.length;
        if (props > 8) {
          findings.push({
            type: 'ast',
            pattern: 'Too Many Props',
            severity: 'medium',
            category: 'architecture',
            filePath,
            lineNumber: path.node.loc?.start.line || 0,
            description: `Component receives ${props} props, indicating tight coupling`,
            suggestion: 'Use composition or context to reduce prop count',
            codeSnippet: getCodeSnippet(content, path.node.loc?.start.line || 0),
          });
        }
      },

      // 3. Detect inline function definitions in JSX
      JSXExpressionContainer(path) {
        if (t.isArrowFunctionExpression(path.node.expression)) {
          findings.push({
            type: 'ast',
            pattern: 'Inline Function in JSX',
            severity: 'medium',
            category: 'performance',
            filePath,
            lineNumber: path.node.loc?.start.line || 0,
            description: 'Inline function creates new reference on every render',
            suggestion: 'Extract to useCallback or define outside component',
            codeSnippet: getCodeSnippet(content, path.node.loc?.start.line || 0),
          });
        }
      },

      // 4. Detect useState with complex initial state
      CallExpression(path) {
        if (
          t.isIdentifier(path.node.callee) &&
          path.node.callee.name === 'useState'
        ) {
          const arg = path.node.arguments[0];
          if (
            t.isObjectExpression(arg) ||
            t.isArrayExpression(arg) ||
            t.isCallExpression(arg)
          ) {
            findings.push({
              type: 'ast',
              pattern: 'Complex useState Initial Value',
              severity: 'medium',
              category: 'performance',
              filePath,
              lineNumber: path.node.loc?.start.line || 0,
              description: 'Complex initial state runs on every render',
              suggestion: 'Use lazy initialization: useState(() => complexValue)',
              codeSnippet: getCodeSnippet(content, path.node.loc?.start.line || 0),
            });
          }
        }

        // 5. Detect nested async calls
        if (
          t.isIdentifier(path.node.callee) &&
          path.node.callee.name === 'fetch'
        ) {
          let hasNested = false;
          path.traverse({
            CallExpression(innerPath) {
              if (
                t.isIdentifier(innerPath.node.callee) &&
                innerPath.node.callee.name === 'fetch'
              ) {
                hasNested = true;
              }
            },
          });

          if (hasNested) {
            findings.push({
              type: 'ast',
              pattern: 'Nested API Calls',
              severity: 'high',
              category: 'performance',
              filePath,
              lineNumber: path.node.loc?.start.line || 0,
              description: 'Sequential API calls block each other',
              suggestion: 'Use Promise.all() or parallel requests',
              codeSnippet: getCodeSnippet(content, path.node.loc?.start.line || 0),
            });
          }
        }
      },

      // 6. Detect large bundle imports
      ImportDeclaration(path) {
        const source = path.node.source.value;
        const largeLibs = ['moment', 'lodash', 'date-fns', 'rxjs'];
        
        if (largeLibs.some(lib => source.includes(lib))) {
          const isFullImport = path.node.specifiers.some(
            spec => t.isImportNamespaceSpecifier(spec) || t.isImportDefaultSpecifier(spec)
          );

          if (isFullImport) {
            findings.push({
              type: 'ast',
              pattern: 'Large Library Import',
              severity: 'high',
              category: 'bundle',
              filePath,
              lineNumber: path.node.loc?.start.line || 0,
              description: `Full import of ${source} increases bundle size`,
              suggestion: `Import specific functions: import { func } from '${source}'`,
              codeSnippet: getCodeSnippet(content, path.node.loc?.start.line || 0),
            });
          }
        }
      },
    });
  } catch (error) {
    console.error(`AST parse error in ${filePath}:`, error);
  }

  return findings;
}

function getCodeSnippet(content: string, lineNumber: number): string {
  const lines = content.split('\n');
  const start = Math.max(0, lineNumber - 3);
  const end = Math.min(lines.length, lineNumber + 2);
  return lines.slice(start, end).join('\n');
}