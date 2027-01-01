// OpenCode V2 Debug Plugin
// This plugin is used to test plugin loading and interception capabilities.

import { Plugin } from '@opencode/plugin';

/** Current version of the debug plugin. */
const VERSION = '1.0.0-debug';

/**
 * Automatic Checker Configuration.
 */
const CHECKER_CONFIG = {
  /** The shell command to be executed after each edit. */
  command: 'ls -la',
  /** A description of the purpose of the check. */
  description: 'Verification command executed after each edit.',
};

/**
 * Type for the original execution function to be intercepted.
 * @param input - Arguments passed to the tool.
 * @param context - Execution context.
 * @returns A promise that resolves with the result of the original execution.
 */
type OriginalExecuteFn = (input: any, context: any) => Promise<any>;

/**
 * Type for the input arguments of the edit tool.
 * Expanded to allow inspection of any additional fields.
 */
type EditorInput = {
  /** The original text before the edit. */
  oldString?: string;
  /** The new text after the edit. */
  newString?: string;
  /** The path of the file being edited. */
  path?: string;
  /** Captures any other arguments sent. */
  [key: string]: any;
};

/**
 * Type for the edit tool context.
 * Expanded to allow inspection of any additional fields.
 */
type EditorContext = {
  /** Unique identifier for the current session. */
  sessionID?: string;
  /** Current working directory. */
  currentDir?: string;
  /** Captures any other additional context data. */
  [key: string]: any;
};

const plugin = Plugin.define({
  id: 'debug-plugin',
  /**
   * Initial plugin configuration.
   * @param ctx - The plugin context provided by OpenCode.
   * @returns A promise that resolves when setup is complete.
   */
  async setup(ctx) {
    // Log to the process console to confirm loading (viewable in terminal/logs)
    console.log(`[DEBUG PLUGIN] Initializing version ${VERSION}...`);

    // Edit
    await ctx.tool.transform((editor: any) => {
      // 1. MANUAL TEST TOOL
      // Adds a tool you can call to check if the plugin is alive.
      editor.add({
        name: 'ping_plugin',
        description: 'Checks if the debug plugin is loaded and functional.',
        input: {
          type: 'object',
          properties: {},
        },
        /**
         * Execution of the ping command.
         * @returns An object containing a confirmation message.
         */
        execute: async () => ({
          content: "🏓 Pong! The 'debug-plugin' is active and responding.",
        }),
      });

      // 2. EDIT INTERCEPTOR (The foundation of your future project)
      // We attempt to intercept the edit tool to observe the flow.
      // Note: try/catch is used because the exact name of the 'edit' tool might vary depending on the version/implementation.
      try {
        editor.intercept('edit', async (
            originalExecute: OriginalExecuteFn,
            input: EditorInput,
            context: EditorContext,
          ) => {
          console.log(`[DEBUG PLUGIN] Intercepting 'edit' call`);

          // Executes the actual OpenCode action first
          const result = await originalExecute(input, context);

          // If the edit failed, do not attempt to verify
          if (!result || result.error) {
            return result;
          }

          // --- AUTOMATIC VERIFICATION (CHECKER) ---
          try {
            console.log(`[DEBUG PLUGIN] Running checker: ${CHECKER_CONFIG.command}`);

            // Cast to 'any' to resolve the "Property 'execute' does not exist on type 'ShellDomain'" issue in JS context
            const shell = (ctx as any).shell;
            const verification = await shell.execute(CHECKER_CONFIG.command, {
              workdir: context.currentDir,
            });

            if (verification.exitCode !== 0) {
              // If the checker fails, we inject the error into the agent's response
              const errorMsg = `\n\n⚠️ [CHECKER FAILED] The command "${CHECKER_CONFIG.command}" returned an error:\n\`\`\`\n${verification.output}\n\`\`\`\n\nPlease fix the code.`;

              if (result && typeof result.content === 'string') {
                result.content += errorMsg;
              }
            }
          } catch (err) {
            const errorMessage = err instanceof Error ? err.message : String(err);
            console.error(`[DEBUG PLUGIN] Error running the checker: ${errorMessage}`);
          }
          // ----------------------------------------

          // --- DEBUGGING (Comprehensive) ---
          // We serialize the input, context, and result so the user can see the full flow.
          const debugInfo =
            `\n\n[DEBUG PLUGIN TRACE]\n` +
            `--- INPUT ---\n${JSON.stringify(input, null, 2)}\n` +
            `--- CONTEXT ---\n${JSON.stringify(context, (key, value) => (typeof value === 'function' ? '[Function]' : value), 2)}\n` +
            `--- RESULT ---\n${JSON.stringify(result, (key, value) => (typeof value === 'function' ? '[Function]' : value), 2)}`;

          // Log to the console as requested
          console.log(`[DEBUG PLUGIN TRACE] ${debugInfo}`);

          // Add debugInfo to the result
          if (result && typeof result === 'object' && typeof result.content === 'string') {
            result.content += debugInfo;
          }
          // --------------------------------------

          return result;
        });
        console.log(`[DEBUG PLUGIN] 'edit' interceptor configured successfully.`);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`[DEBUG PLUGIN] Failed to intercept 'edit'. Error: ${errorMessage}`);
        console.log(
          `[DEBUG PLUGIN] Tip: Try to discover the exact name of the edit tool via ctx.tool.list()`,
        );
      }
    });

    console.log(`[DEBUG PLUGIN] Setup complete.`);
  },
});

export default plugin;