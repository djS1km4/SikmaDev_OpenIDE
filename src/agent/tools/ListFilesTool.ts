import * as vscode from 'vscode';
import { Tool } from './Tool';

export class ListFilesTool implements Tool {
  public name = 'list_files';
  public description = 'Lists all files in the current workspace directory.';

  public async execute(): Promise<string> {
    if (!vscode.workspace.workspaceFolders) {
      return 'No workspace is open.';
    }

    const workspaceFolder = vscode.workspace.workspaceFolders[0].uri;
    const files = await vscode.workspace.fs.readDirectory(workspaceFolder);

    return files.map(([name, type]) => type === vscode.FileType.Directory ? `${name}/` : name).join('\n');
  }
}