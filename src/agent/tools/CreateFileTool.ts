import * as vscode from 'vscode';
import { Tool } from './Tool';

export class CreateFileTool implements Tool {
    name = 'create_file';
    description = 'Creates a new file with specified content. Args: file path (string), content (string)';

    async execute(filePath: string, content: string): Promise<string> {
        try {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders) {
                return 'Error: No workspace folder is open.';
            }

            const absolutePath = vscode.Uri.joinPath(workspaceFolders[0].uri, filePath);
            
            // Check if file already exists
            try {
                await vscode.workspace.fs.stat(absolutePath);
                return `Error: File '${filePath}' already exists.`;
            } catch {
                // File does not exist, proceed to create it
            }

            const writeData = Buffer.from(content, 'utf8');
            await vscode.workspace.fs.writeFile(absolutePath, writeData);
            return `File '${filePath}' created successfully.`;
        } catch (error) {
            if (error instanceof Error) {
                return `Error creating file: ${error.message}`;
            }
            return 'An unknown error occurred while creating the file.';
        }
    }
}