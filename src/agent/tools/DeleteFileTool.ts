import * as vscode from 'vscode';
import { Tool } from './Tool';

export class DeleteFileTool implements Tool {
    name = 'delete_file';
    description = 'Deletes a file. Args: file path (string)';

    async execute(filePath: string): Promise<string> {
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

            await vscode.workspace.fs.delete(absolutePath);
            return `File '${filePath}' deleted successfully.`;
        } catch (error) {
            if (error instanceof Error) {
                return `Error deleting file: ${error.message}`;
            }
            return 'An unknown error occurred while deleting the file.';
        }
    }
}