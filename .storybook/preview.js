import '@wikimedia/codex-design-tokens/dist/theme-wikimedia-ui.css';
import '@wikimedia/codex/dist/codex.style.css';
import '../stories/wiki-frame.css';
import '../stories/sim/skin.css';

/** The three layout widths used across the docs. */
const viewports = {
	phone: { name: 'Phone 360 × 800', styles: { width: '360px', height: '800px' }, type: 'mobile' },
	tablet: { name: 'Tablet 768 × 1024', styles: { width: '768px', height: '1024px' }, type: 'tablet' },
	desktop: { name: 'Desktop 1280 × 800', styles: { width: '1280px', height: '800px' }, type: 'desktop' }
};

export default {
	parameters: {
		layout: 'fullscreen',
		viewport: { options: viewports },
		a11y: { test: 'error' },
		options: {
			storySort: {
				order: [ 'Introduction', 'Landing page', 'User stories', 'Flows', 'Screens', 'Components', 'Guides', 'Limits' ]
			}
		}
	}
};
