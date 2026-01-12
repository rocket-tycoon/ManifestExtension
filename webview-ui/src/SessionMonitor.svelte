<script lang="ts">
  import { onMount } from 'svelte';
  import { vscode } from './lib/vscode';

  interface Session {
    id: string;
    featureId: string;
    goal: string;
    status: 'active' | 'completed' | 'failed';
  }

  interface Task {
    id: string;
    title: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    agentType: string;
    branch?: string;
  }

  let session: Session | null = $state(null);
  let tasks: Task[] = $state([]);

  onMount(() => {
    window.addEventListener('message', (event) => {
      const message = event.data;
      if (message.type === 'init') {
        session = message.session;
        tasks = message.tasks ?? [];
      }
      if (message.type === 'taskUpdate') {
        const idx = tasks.findIndex(t => t.id === message.task.id);
        if (idx >= 0) {
          tasks[idx] = message.task;
        }
      }
    });
  });

  function stopTask(taskId: string) {
    vscode.postMessage({ type: 'stopTask', taskId });
  }

  function completeSession() {
    if (session) {
      vscode.postMessage({ type: 'completeSession', sessionId: session.id });
    }
  }

  function getStatusIcon(status: Task['status']): string {
    switch (status) {
      case 'pending': return '⏳';
      case 'running': return '🔄';
      case 'completed': return '✅';
      case 'failed': return '❌';
    }
  }

  function completedCount(): number {
    return tasks.filter(t => t.status === 'completed').length;
  }
</script>

<div class="p-4 bg-gray-900 text-gray-100 min-h-screen">
  {#if session}
    <header class="flex justify-between items-center mb-4 border-b border-gray-700 pb-4">
      <div>
        <h1 class="text-xl font-bold">Session: {session.goal}</h1>
        <p class="text-sm text-gray-400">Status: {session.status}</p>
      </div>
      <button
        onclick={() => vscode.postMessage({ type: 'stopAll' })}
        class="px-3 py-1 bg-red-600 rounded hover:bg-red-700"
      >
        Stop All
      </button>
    </header>

    <section class="mb-6">
      <h2 class="text-lg font-semibold mb-2">Progress</h2>
      <div class="w-full bg-gray-700 rounded-full h-4">
        <div
          class="bg-green-600 h-4 rounded-full transition-all"
          style="width: {tasks.length > 0 ? (completedCount() / tasks.length) * 100 : 0}%"
        ></div>
      </div>
      <p class="text-sm text-gray-400 mt-1">{completedCount()}/{tasks.length} tasks complete</p>
    </section>

    <section>
      <h2 class="text-lg font-semibold mb-2">Tasks</h2>
      <ul class="space-y-2">
        {#each tasks as task}
          <li class="bg-gray-800 rounded p-3 flex justify-between items-center">
            <div>
              <span class="mr-2">{getStatusIcon(task.status)}</span>
              <span class="font-medium">{task.title}</span>
              <p class="text-sm text-gray-400">
                Agent: {task.agentType}
                {#if task.branch}
                  | Branch: {task.branch}
                {/if}
              </p>
            </div>
            <div class="flex gap-2">
              {#if task.status === 'running'}
                <button
                  onclick={() => stopTask(task.id)}
                  class="px-2 py-1 bg-red-600 rounded text-sm hover:bg-red-700"
                >
                  Stop
                </button>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
    </section>

    <footer class="flex gap-2 pt-4 mt-4 border-t border-gray-700">
      <button
        onclick={completeSession}
        class="px-4 py-2 bg-green-600 rounded hover:bg-green-700"
        disabled={session.status !== 'active'}
      >
        Complete Session
      </button>
    </footer>
  {:else}
    <div class="flex items-center justify-center h-64">
      <p class="text-gray-400">No active session</p>
    </div>
  {/if}
</div>
