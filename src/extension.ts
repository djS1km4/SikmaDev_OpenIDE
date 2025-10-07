import * as vscode from 'vscode';
import { AgentService } from './agent/AgentService';
import * as os from 'os';
import { spawn } from 'child_process';

export function activate(context: vscode.ExtensionContext) {
    const agentService = new AgentService();
    const provider = new AgentViewProvider(context.extensionUri, agentService);

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(AgentViewProvider.viewType, provider));
}

class AgentViewProvider implements vscode.WebviewViewProvider {

    public static readonly viewType = 'sikma-dev-ide-2025.view';

    private _view?: vscode.WebviewView;

    constructor(
        private readonly _extensionUri: vscode.Uri,
        private readonly _agentService: AgentService
    ) { }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                this._extensionUri
            ]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);
        this._agentService.setWebview(webviewView.webview);

        const writeEmitter = new vscode.EventEmitter<string>();
        const shell = os.platform() === 'win32' ? 'powershell.exe' : 'bash';
        const ptyProcess = spawn(shell, [], {
            cwd: vscode.workspace.workspaceFolders?.[0].uri.fsPath || os.homedir(),
            env: process.env
        });

        ptyProcess.stdout.on('data', (data) => {
            writeEmitter.fire(data.toString());
        });

        ptyProcess.stderr.on('data', (data) => {
            writeEmitter.fire(data.toString());
        });

        const pty: vscode.Pseudoterminal = {
            onDidWrite: writeEmitter.event,
            open: () => {},
            close: () => {
                ptyProcess.kill();
            },
            handleInput: (data: string) => {
                ptyProcess.stdin.write(data);
            }
        };

        const terminal = vscode.window.createTerminal({ name: 'SIKMA DEV IDE Terminal', pty });
        terminal.show();

        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'user_prompt':
                    {
                        await this._agentService.processRequest(data.payload);
                        break;
                    }
                case 'terminal_data':
                    if (pty.handleInput) {
                        pty.handleInput(data.payload);
                    }
                    break;
            }
        });

        webviewView.onDidDispose(() => {
            terminal.dispose();
        });
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        const webviewUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'dist', 'webview-ui'));
        const nonce = getNonce();

        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <base href="${webviewUri}/">
                <title>SIKMA DEV IDE</title>
            </head>
            <body>
                <div id="root"></div>
                <script nonce="${nonce}" src="./index.js"></script>
            </body>
            </html>`;
    }
}

function getNonce() {
    let text = '';
    const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    for (let i = 0; i < 32; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

export function deactivate() {}
