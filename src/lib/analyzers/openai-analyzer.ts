// lib/analyzers/openai-analyzer.ts
import OpenAI from 'openai';

const OPENAI_API_KEY=""

export interface AIFinding {
  type: 'ai';
  pattern: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  filePath: string;
  lineNumber: number;
  description: string;
  suggestion: string;
  codeSnippet: string;
  confidence: number;
}

const openai = new OpenAI({
  apiKey: OPENAI_API_KEY,
});

export async function analyzeWithAI(
  filePath: string,
  content: string
): Promise<AIFinding[]> {
  if (!OPENAI_API_KEY) {
    console.warn('OpenAI API key not set, skipping AI analysis');
    return [];
  }

  // Only analyze files under 2000 lines to save API costs
  const lines = content.split('\n');
  if (lines.length > 2000) {
    return [];
  }

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an expert React/Next.js code reviewer. Analyze the code for:
- Performance issues (re-renders, heavy computations, memory leaks)
- Security vulnerabilities (XSS, injection, exposed secrets)
- Best practices violations
- Accessibility issues
- Code smells

Return findings as JSON array:
[
  {
    "pattern": "Issue Name",
    "severity": "critical|high|medium|low",
    "category": "performance|security|accessibility|best-practice",
    "lineNumber": 10,
    "description": "What's wrong",
    "suggestion": "How to fix",
    "confidence": 0.9
  }
]

Only return real issues, not nitpicks. Be concise.`,
        },
        {
          role: 'user',
          content: `File: ${filePath}\n\n${content}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    });

    const aiResponse = response.choices[0].message.content;
    if (!aiResponse) return [];

    // Parse AI response
    const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    const aiFindings = JSON.parse(jsonMatch[0]);

    return aiFindings.map((finding: any) => ({
      type: 'ai',
      pattern: finding.pattern,
      severity: finding.severity,
      category: finding.category,
      filePath,
      lineNumber: finding.lineNumber || 1,
      description: finding.description,
      suggestion: finding.suggestion,
      codeSnippet: getCodeSnippet(content, finding.lineNumber || 1),
      confidence: finding.confidence || 0.8,
    }));
  } catch (error) {
    console.error(`AI analysis error for ${filePath}:`, error);
    return [];
  }
}

function getCodeSnippet(content: string, lineNumber: number): string {
  const lines = content.split('\n');
  const start = Math.max(0, lineNumber - 3);
  const end = Math.min(lines.length, lineNumber + 2);
  return lines.slice(start, end).join('\n');
}