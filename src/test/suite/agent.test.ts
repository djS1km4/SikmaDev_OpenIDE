import * as assert from 'assert';
import * as vscode from 'vscode';
import { ToolRegistry } from '../../agent/tools/ToolRegistry';
import { ListFilesTool } from '../../agent/tools/ListFilesTool';
import { CreateFileTool } from '../../agent/tools/CreateFileTool';
import { UpdateFileTool } from '../../agent/tools/UpdateFileTool';
import { DeleteFileTool } from '../../agent/tools/DeleteFileTool';

suite('Agent Test Suite', () => {
    vscode.window.showInformationMessage('Start all tests.');

    test('ToolRegistry should register and retrieve a tool', () => {
        const toolRegistry = ToolRegistry.getInstance();
        const listFilesTool = new ListFilesTool();
        toolRegistry.registerTool(listFilesTool);

        const retrievedTool = toolRegistry.getTool('list_files');
        assert.strictEqual(retrievedTool, listFilesTool, "Tool should be correctly retrieved from the registry");
    });

    test('CreateFileTool should create a new file', async () => {
        const createFileTool = new CreateFileTool();
        const testFileName = 'test-create.txt';
        const testFileContent = 'This is a test file.';

        const result = await createFileTool.execute(testFileName, testFileContent);
        assert.strictEqual(result, `File '${testFileName}' created successfully.`, "CreateFileTool should report successful file creation");

        // Verify file exists
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders) {
            const fileUri = vscode.Uri.joinPath(workspaceFolders[0].uri, testFileName);
            const fileContent = await vscode.workspace.fs.readFile(fileUri);
            assert.strictEqual(fileContent.toString(), testFileContent, "The content of the created file should match the specified content");

            // Cleanup
            await vscode.workspace.fs.delete(fileUri);
        }
    });

    test('UpdateFileTool should update an existing file', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            assert.fail("No workspace folder is open, cannot run update test.");
        }

        const testFileName = 'test-update.txt';
        const initialContent = 'Initial content.';
        const updatedContent = 'Updated content.';
        const fileUri = vscode.Uri.joinPath(workspaceFolders[0].uri, testFileName);

        // Create a file to update
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from(initialContent, 'utf8'));

        const updateFileTool = new UpdateFileTool();
        const result = await updateFileTool.execute(testFileName, updatedContent);
        assert.strictEqual(result, `File '${testFileName}' updated successfully.`, "UpdateFileTool should report successful file update");

        // Verify file content is updated
        const fileContent = await vscode.workspace.fs.readFile(fileUri);
        assert.strictEqual(fileContent.toString(), updatedContent, "The file content should be updated");

        // Cleanup
        await vscode.workspace.fs.delete(fileUri);
    });

    test('DeleteFileTool should delete a file', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders) {
            assert.fail("No workspace folder is open, cannot run delete test.");
        }

        const testFileName = 'test-delete.txt';
        const fileUri = vscode.Uri.joinPath(workspaceFolders[0].uri, testFileName);

        // Create a file to delete
        await vscode.workspace.fs.writeFile(fileUri, Buffer.from('to be deleted', 'utf8'));

        const deleteFileTool = new DeleteFileTool();
        const result = await deleteFileTool.execute(testFileName);
        assert.strictEqual(result, `File '${testFileName}' deleted successfully.`, "DeleteFileTool should report successful file deletion");

        // Verify file is deleted
        try {
            await vscode.workspace.fs.stat(fileUri);
            assert.fail("File should have been deleted");
        } catch (error) {
            // Expected error, file not found
        }
    });
});