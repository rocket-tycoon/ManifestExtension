<script lang="ts">
  import { vscode } from '../lib/vscode';

  interface Version {
    version: number;
    message: string;
    author: 'user' | 'agent' | 'system';
    createdAt: string;
  }

  interface Props {
    featureId: string;
    currentVersion: number;
    versions: Version[];
  }

  let { featureId, currentVersion, versions }: Props = $props();

  function viewVersion(version: number) {
    vscode.postMessage({ type: 'viewVersion', featureId, version });
  }

  function restoreVersion(version: number) {
    vscode.postMessage({ type: 'restoreVersion', featureId, version });
  }

  function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function getAuthorLabel(author: Version['author']): string {
    switch (author) {
      case 'user': return '👤';
      case 'agent': return '🤖';
      case 'system': return '⚙️';
    }
  }
</script>

<div class="space-y-2">
  <h3 class="font-semibold">Version History</h3>
  <ul class="space-y-1 max-h-64 overflow-y-auto">
    {#each versions as v}
      <li class="flex items-center justify-between bg-gray-800 rounded p-2 text-sm">
        <div>
          <span class="font-mono text-gray-400">v{v.version}</span>
          <span class="ml-2">{getAuthorLabel(v.author)}</span>
          <span class="ml-2">{v.message}</span>
          <span class="text-gray-500 ml-2">{formatDate(v.createdAt)}</span>
        </div>
        <div class="flex gap-2">
          <button
            onclick={() => viewVersion(v.version)}
            class="text-blue-400 hover:text-blue-300"
          >
            View
          </button>
          {#if v.version !== currentVersion}
            <button
              onclick={() => restoreVersion(v.version)}
              class="text-yellow-400 hover:text-yellow-300"
            >
              Restore
            </button>
          {/if}
        </div>
      </li>
    {/each}
  </ul>
</div>
