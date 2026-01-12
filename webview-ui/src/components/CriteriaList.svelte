<script lang="ts">
  interface Criterion {
    id: string;
    text: string;
    status: 'pending' | 'complete' | 'blocked';
    verification: 'manual' | 'test';
    testFile?: string;
  }

  interface Props {
    criteria: Criterion[];
    onchange?: () => void;
  }

  let { criteria = $bindable(), onchange }: Props = $props();

  function addCriterion() {
    criteria = [...criteria, {
      id: crypto.randomUUID(),
      text: '',
      status: 'pending',
      verification: 'manual',
    }];
    onchange?.();
  }

  function removeCriterion(id: string) {
    criteria = criteria.filter(c => c.id !== id);
    onchange?.();
  }

  function toggleStatus(criterion: Criterion) {
    const next: Record<Criterion['status'], Criterion['status']> = {
      pending: 'complete',
      complete: 'blocked',
      blocked: 'pending',
    };
    criterion.status = next[criterion.status];
    criteria = [...criteria];
    onchange?.();
  }

  function getStatusIcon(status: Criterion['status']): string {
    switch (status) {
      case 'pending': return '☐';
      case 'complete': return '☑';
      case 'blocked': return '⊘';
    }
  }
</script>

<div class="space-y-2">
  {#each criteria as criterion}
    <div class="flex items-center gap-2 bg-gray-800 rounded p-2">
      <button
        onclick={() => toggleStatus(criterion)}
        class="text-lg hover:opacity-80"
        title="Toggle status"
      >
        {getStatusIcon(criterion.status)}
      </button>
      <input
        type="text"
        bind:value={criterion.text}
        onchange={onchange}
        placeholder="Acceptance criterion..."
        class="flex-1 bg-transparent border-b border-gray-700 focus:border-blue-500 outline-none px-1"
      />
      <select
        bind:value={criterion.verification}
        onchange={onchange}
        class="bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm"
      >
        <option value="manual">Manual</option>
        <option value="test">Test</option>
      </select>
      {#if criterion.verification === 'test'}
        <input
          type="text"
          bind:value={criterion.testFile}
          onchange={onchange}
          placeholder="test file..."
          class="w-32 bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm"
        />
      {/if}
      <button
        onclick={() => removeCriterion(criterion.id)}
        class="text-red-500 hover:text-red-400"
        title="Remove"
      >
        ✕
      </button>
    </div>
  {/each}
  <button
    onclick={addCriterion}
    class="text-sm text-blue-400 hover:text-blue-300"
  >
    + Add Criterion
  </button>
</div>
