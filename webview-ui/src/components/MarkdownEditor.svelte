<script lang="ts">
  interface Props {
    value: string;
    onchange?: () => void;
  }

  let { value = $bindable(), onchange }: Props = $props();
  let showPreview = $state(false);
</script>

<div class="border border-gray-700 rounded">
  <div class="flex border-b border-gray-700">
    <button
      onclick={() => showPreview = false}
      class="px-3 py-1 text-sm {!showPreview ? 'bg-gray-700' : 'hover:bg-gray-800'}"
    >
      Edit
    </button>
    <button
      onclick={() => showPreview = true}
      class="px-3 py-1 text-sm {showPreview ? 'bg-gray-700' : 'hover:bg-gray-800'}"
    >
      Preview
    </button>
  </div>
  {#if showPreview}
    <div class="p-3 prose prose-invert max-w-none">
      {value || 'Nothing to preview'}
    </div>
  {:else}
    <textarea
      bind:value
      onchange={onchange}
      rows="6"
      class="w-full bg-transparent p-3 outline-none resize-y font-mono text-sm"
      placeholder="Enter markdown content..."
    ></textarea>
  {/if}
</div>
