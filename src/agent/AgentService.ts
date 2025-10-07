import * as vscode from 'vscode';
import { ToolRegistry } from './tools/ToolRegistry';
import { ListFilesTool } from './tools/ListFilesTool';
import { CreateFileTool } from './tools/CreateFileTool';
import { UpdateFileTool } from './tools/UpdateFileTool';
import { DeleteFileTool } from './tools/DeleteFileTool';

export class AgentService {
  private webview: vscode.Webview | undefined;
  private toolRegistry: ToolRegistry;
  private cancellationTokenSource: vscode.CancellationTokenSource | null = null;

  constructor() {
    this.toolRegistry = ToolRegistry.getInstance();
    this.toolRegistry.registerTool(new ListFilesTool());
    this.toolRegistry.registerTool(new CreateFileTool());
    this.toolRegistry.registerTool(new UpdateFileTool());
    this.toolRegistry.registerTool(new DeleteFileTool());
  }

  public setWebview(webview: vscode.Webview) {
    this.webview = webview;
  }

  public async processRequest(prompt: string): Promise<void> {
    if (this.cancellationTokenSource) {
      // A request is already in progress.
      return;
    }
    if (!this.webview) {
      return;
    }

    this.cancellationTokenSource = new vscode.CancellationTokenSource();
    const token = this.cancellationTokenSource.token;

    try {
      const [toolName, ...args] = this.parsePrompt(prompt);
      const tool = this.toolRegistry.getTool(toolName);

      if (tool) {
        const result = await tool.execute(...args);
        if (token.isCancellationRequested) {
          return;
        }
        this.sendMessageToWebview({
          type: 'agent_response',
          payload: { type: 'code', content: result },
        });
      } else {
        // Simulate an async call to an LLM
        await new Promise(resolve => setTimeout(resolve, 1000));
        if (token.isCancellationRequested) {
          return;
        }
        const response = `LLM Response for: "${prompt}"`;
        this.sendMessageToWebview({
          type: 'agent_response',
          payload: { type: 'text', content: response },
        });
      }
    } catch (error) {
      if (error instanceof Error) {
        this.sendMessageToWebview({
          type: 'agent_response',
          payload: { type: 'text', content: `Error: ${error.message}` },
        });
      }
    } finally {
      this.cancellationTokenSource?.dispose();
      this.cancellationTokenSource = null;
    }
  }

  private parsePrompt(prompt: string): string[] {
    const parts = prompt.trim().match(/(\w+)|'[^']*'/g) || [];
    return parts.map(part => part.startsWith("'") ? part.slice(1, -1) : part);
  }

  public stopRequest(): void {
    if (this.cancellationTokenSource) {
      this.cancellationTokenSource.cancel();
    }
  }

  private sendMessageToWebview(message: any) {
    this.webview?.postMessage(message);
  }
}