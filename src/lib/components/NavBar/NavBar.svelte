<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import { AUTHORNAME, MENULINK } from '$lib/config';

	const featureFlags = getContext<Record<string, boolean>>('featureFlags');
	let theme = $state<'light' | 'dark'>('dark');
	const menuLinks = $derived(
		MENULINK.filter(({ title }) => title.toLowerCase() !== 'blog' || featureFlags?.showBlog === true)
	);
	const themeActionLabel = $derived(
		theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
	);

	onMount(() => {
		const savedTheme = localStorage.getItem('theme');
		if (savedTheme === 'light' || savedTheme === 'dark') {
			theme = savedTheme;
			document.documentElement.setAttribute('data-theme', theme);
		}
	});

	function toggleTheme() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.setAttribute('data-theme', theme);
		localStorage.setItem('theme', theme);
	}
</script>

<header class="flex w-full flex-col items-start gap-5 border-b border-base-content/10 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
	<a href="/" aria-label="hufghani.dev home" class="site-wordmark" title={`${AUTHORNAME} home`}>
		<span aria-hidden="true">{AUTHORNAME}</span>
	</a>

	<nav aria-label="Main navigation" class="flex w-full flex-wrap items-center gap-x-5 gap-y-3 text-sm text-base-content/70 sm:w-auto sm:gap-7">
		{#each menuLinks as item}
			<a
				href={`/${item.link}`}
				aria-label={item.fullTitle ?? item.title}
				class="transition-colors duration-200 hover:text-base-content"
				{...(item.isExternal ? { target: '_blank', rel: 'noreferrer' } : {})}
			>
				{item.title}
			</a>
		{/each}
		<button type="button" class="btn btn-ghost btn-circle btn-sm" aria-label={themeActionLabel} title={themeActionLabel} onclick={toggleTheme}>
			{#if theme === 'dark'}
				<svg aria-hidden="true" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>
			{:else}
				<svg aria-hidden="true" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/></svg>
			{/if}
		</button>
	</nav>
</header>
