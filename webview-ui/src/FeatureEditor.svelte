<script lang="ts">
  import { onMount } from 'svelte';
  import { vscode } from './lib/vscode';
  import CriteriaList from './components/CriteriaList.svelte';
  import MarkdownEditor from './components/MarkdownEditor.svelte';
  import FileList from './components/FileList.svelte';

  interface Feature {
    id: string;
    moduleId: string;
    title: string;
    state: 'proposed' | 'specified' | 'implemented' | 'deprecated';
    content: {
      description: string;
      technicalNotes: string;
      keyFiles: string[];
    };
    currentVersion: number;
  }

  interface Criterion {
    id: string;
    text: string;
    status: 'pending' | 'complete' | 'blocked';
    verification: 'manual' | 'test';
    testFile?: string;
  }

  let feature: Feature | null = $state(null);
  let criteria: Criterion[] = $state([]);
  let isDirty = $state(false);

  const states = ['proposed', 'specified', 'implemented', 'deprecated'] as const;

  onMount(() => {
    window.addEventListener('message', (event) => {
      const message = event.data;
      if (message.type === 'init') {
        feature = message.feature;
        criteria = message.criteria ?? [];
      }
    });
  });

  function handleSave() {
    if (feature) {
      vscode.postMessage({ type: 'save', feature, criteria });
      isDirty = false;
    }
  }

  function handleStartSession() {
    if (feature) {
      vscode.postMessage({ type: 'startSession', featureId: feature.id });
    }
  }

  function markDirty() {
    isDirty = true;
  }
</script>

<div class="p-4 bg-gray-900 text-gray-100 min-h-screen">
  {#if feature}
    <header class="flex justify-between items-center mb-4 border-b border-gray-700 pb-4">
      <div class="flex items-center gap-4">
        <h1 class="text-xl font-bold">{feature.title}</h1>
        <span class="text-sm text-gray-400">v{feature.currentVersion}</span>
      </div>
      <div class="flex gap-2">
        <button
          onclick={handleSave}
          disabled={!isDirty}
          class="px-3 py-1 bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Save
        </button>
      </div>
    </header>

    <div class="grid gap-4">
      <div class="flex gap-4">
        <label class="flex items-center gap-2">
          <span class="text-sm text-gray-400">State:</span>
          <select
            bind:value={feature.state}
            onchange={markDirty}
            class="bg-gray-800 border border-gray-700 rounded px-2 py-1"
          >
            {#each states as state}
              <option value={state}>{state}</option>
            {/each}
          </select>
        </label>
      </div>

      <section>
        <h2 class="text-lg font-semibold mb-2">Description</h2>
        <MarkdownEditor
          bind:value={feature.content.description}
          onchange={markDirty}
        />
      </section>

      <section>
        <h2 class="text-lg font-semibold mb-2">Acceptance Criteria</h2>
        <CriteriaList bind:criteria onchange={markDirty} />
      </section>

      <section>
        <h2 class="text-lg font-semibold mb-2">Technical Notes</h2>
        <MarkdownEditor
          bind:value={feature.content.technicalNotes}
          onchange={markDirty}
        />
      </section>

      <section>
        <h2 class="text-lg font-semibold mb-2">Key Files</h2>
        <FileList bind:files={feature.content.keyFiles} onchange={markDirty} />
      </section>

      <footer class="flex gap-2 pt-4 border-t border-gray-700">
        <button
          onclick={handleStartSession}
          class="px-4 py-2 bg-green-600 rounded hover:bg-green-700"
        >
          ▶ Start Session
        </button>
      </footer>
    </div>
  {:else}
    <div class="flex items-center justify-center h-64">
      <p class="text-gray-400">Loading feature...</p>
    </div>
  {/if}
</div>
