<script lang="ts">
  interface Props {
    files: string[];
    onchange?: () => void;
  }

  let { files = $bindable(), onchange }: Props = $props();

  function addFile() {
    files = [...files, ''];
    onchange?.();
  }

  function removeFile(index: number) {
    files = files.filter((_, i) => i !== index);
    onchange?.();
  }

  function updateFile(index: number, value: string) {
    files[index] = value;
    files = [...files];
    onchange?.();
  }
</script>

<div class="space-y-2">
  {#each files as file, i}
    <div class="flex items-center gap-2">
      <span class="text-gray-400">📄</span>
      <input
        type="text"
        value={file}
        onchange={(e) => updateFile(i, e.currentTarget.value)}
        placeholder="src/path/to/file.ts"
        class="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 font-mono text-sm"
      />
      <button
        onclick={() => removeFile(i)}
        class="text-red-500 hover:text-red-400"
        title="Remove"
      >
        ✕
      </button>
    </div>
  {/each}
  <button
    onclick={addFile}
    class="text-sm text-blue-400 hover:text-blue-300"
  >
    + Add File
  </button>
</div>
