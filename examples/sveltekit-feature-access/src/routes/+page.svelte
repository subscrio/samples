<script lang="ts">
  import type { PageData, ActionData } from './$types';
  let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head><title>Report access</title></svelte:head>
<h1>Report access</h1>
{#if data.enabled}
  <a href="/api/export">Export reports</a>
{:else}
  <p>Report export is not included for this account.</p>
{/if}
<p>{data.used} of {data.limit} report slots used.</p>
<form method="POST" action="?/save">
  <label>Report name <input name="name" required maxlength="80" /></label>
  <button disabled={data.used >= data.limit}>Save report</button>
</form>
{#if form?.message}<p role="status">{form.message}</p>{/if}
