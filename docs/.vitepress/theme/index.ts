import DefaultTheme from 'vitepress/theme';
import { h } from 'vue';
import ComponentTeaser from './components/ComponentTeaser.vue';
import ImageZoom from './components/ImageZoom.vue';
import SiteBackground from './components/SiteBackground.vue';
import './custom.css';
import './raised.css';

export default {
  extends: DefaultTheme,
  // The generator writes this into the pages of components with a teaser.
  enhanceApp({ app }) {
    app.component('ComponentTeaser', ComponentTeaser);
  },
  // The living background is behind every page (SiteBackground.vue), and the
  // screenshots of a page open in a zoomable overlay (ImageZoom.vue).
  Layout: () =>
    h(DefaultTheme.Layout, null, { 'layout-top': () => h(SiteBackground), 'layout-bottom': () => h(ImageZoom) })
};
