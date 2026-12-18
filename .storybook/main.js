import remarkGfm from 'remark-gfm';

/** @type { import('@storybook/html-vite').StorybookConfig } */
export default {
	stories: [ '../stories/docs/*.mdx', '../stories/**/*.stories.js' ],
	addons: [
		// remark-gfm: Markdown tables in the .mdx pages.
		{ name: '@storybook/addon-docs', options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [ remarkGfm ] } } } },
		'@storybook/addon-a11y'
	],
	framework: { name: '@storybook/html-vite', options: {} },
	// The landing page, served next to the prototype at /site/ so its links open the flows.
	staticDirs: [ { from: '../site', to: '/site' } ],
	// No anonymous usage data sent to Storybook.
	core: { disableTelemetry: true }
};
