import * as vscode from 'vscode';
import { Tool } from './Tool';

export class UpdateFileTool implements Tool {
    name = 'update_file';
    description = 'Updates an existing file with new content. Args: file path (string), content (string)';

    async execute(filePath: string, content: string): Promise<string> {
        try {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders) {
                return 'Error: No workspace folder is open.';
            }

            const absolutePath = vscode.Uri.joinPath(workspaceFolders[0].uri, filePath);

            // Check if file exists
            try {
                await vscode.workspace.fs.stat(absolutePath);
            } catch {
                return `Error: File '${filePath}' not found.`;
            }

            const writeData = Buffer.from(content, 'utf8');
            await vscode.workspace.fs.writeFile(absolutePath, writeData);
            return `File '${filePath}' updated successfully.`;
        } catch (error) {
            if (error instanceof Error) {
                return `Error updating file: ${error.message}`;
            }
            return 'An unknown error occurred while updating the file.';
        }
    }
}