<script setup lang="ts">
/**
 * The living background behind every page. Purely decorative.
 *
 * This component is the stage: one fixed canvas, its size and colors, the
 * pointer, the scroll position and the frame loop. What is drawn on it is the
 * scene in ../background-scene.ts, which each project has its own of. The
 * stage itself is the same file in the sister projects.
 *
 * It is at full strength over the hero, dims once the reader scrolls on and
 * stays quiet on documentation pages. With reduced motion it is a still image.
 */
import { useData } from 'vitepress';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { createScene, type Stage } from '../background-scene';

/** Strength once the hero is scrolled past, and on documentation pages. */
const DIMMED = 0.55;
const DOCS = 0.4;
/** Without gutters beside the content the scene sits right on the text. */
const NARROW = 0.6;
/** Simulated ahead of the first frame, so the scene never starts empty. */
const WARM_UP_SECONDS = 12;

const { frontmatter } = useData();
const canvas = ref<HTMLCanvasElement>();
const cleanup = new AbortController();
let refresh = () => {};
let stop = () => {};

onMounted(() => {
  const element = canvas.value;
  const ctx = element?.getContext('2d');
  if (!element || !ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 959px)');
  const scene = createScene();
  const stage: Stage = { width: 0, height: 0, scroll: 0, pointer: { x: -9999, y: -9999 }, colors: [], dark: false };
  let raf = 0;
  let last = 0;

  const readColors = () => {
    const styles = getComputedStyle(element);
    stage.colors = ['a', 'b', 'c', 'd'].map((name) => styles.getPropertyValue(`--scene-${name}`).trim());
    stage.dark = document.documentElement.classList.contains('dark');
    scene.resize(stage);
  };

  const dim = () => {
    const home = frontmatter.value.layout === 'home';
    const progress = Math.min(1, window.scrollY / (stage.height || 1));
    const strength = home ? 1 - (1 - DIMMED) * progress : DOCS;
    element.style.opacity = String(strength * (narrow.matches ? NARROW : 1));
  };

  const draw = () => {
    ctx.clearRect(0, 0, stage.width, stage.height);
    scene.draw(ctx, stage);
  };

  const frame = (now: number) => {
    raf = 0;
    // A long pause (background tab, busy page) must not make the scene jump.
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    stage.scroll = window.scrollY;
    scene.step(seconds, stage);
    draw();
    refresh();
  };

  refresh = () => {
    dim();
    if (raf || document.hidden) return;
    raf = requestAnimationFrame(reduced.matches ? () => ((raf = 0), draw()) : frame);
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = element;
    if (!width || !height || (width === stage.width && height === stage.height)) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    element.width = Math.round(width * ratio);
    element.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    Object.assign(stage, { width, height });
    readColors();
    for (let t = 0; t < WARM_UP_SECONDS; t += 0.05) scene.step(0.05, stage);
    refresh();
  };

  const { signal } = cleanup;
  const passive = { passive: true, signal };
  window.addEventListener('scroll', () => refresh(), passive);
  window.addEventListener(
    'pointermove',
    (event) => {
      // A finger that scrolls the page is not pointing at the background.
      if (event.pointerType === 'mouse') Object.assign(stage.pointer, { x: event.clientX, y: event.clientY });
    },
    passive
  );
  document.documentElement.addEventListener(
    'pointerleave',
    () => Object.assign(stage.pointer, { x: -9999, y: -9999 }),
    passive
  );
  document.addEventListener('visibilitychange', () => refresh(), { signal });
  reduced.addEventListener('change', () => refresh(), { signal });
  narrow.addEventListener('change', () => refresh(), { signal });

  const theme = new MutationObserver(() => {
    readColors();
    refresh();
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const size = new ResizeObserver(resize);
  size.observe(element);
  resize();

  stop = () => {
    cancelAnimationFrame(raf);
    theme.disconnect();
    size.disconnect();
    refresh = () => {};
  };
});

watch(
  () => frontmatter.value.layout,
  () => refresh(),
  { flush: 'post' }
);

onBeforeUnmount(() => {
  cleanup.abort();
  stop();
});
</script>

<template>
  <canvas
    ref="canvas"
    class="site-background"
    :class="{ docs: frontmatter.layout !== 'home' }"
    aria-hidden="true"
  ></canvas>
</template>

<style scoped>
.site-background {
  position: fixed;
  inset: 0;
  z-index: -1;
  width: 100%;
  /* The largest viewport, so a mobile address bar does not resize the scene. */
  height: 100vh;
  height: 100lvh;
  pointer-events: none;
}

/* With gutters beside the content, calm the scene down behind the text and let
 * it come through at the sides. Documentation pages have the sidebar on the left
 * and their text in the middle, next to diagrams that need a quiet ground. */
@media (min-width: 960px) {
  .site-background {
    --calm: rgb(0 0 0 / 0.28);

    -webkit-mask-image: linear-gradient(90deg, #000 3%, var(--calm) 14%, var(--calm) 48%, #000 72%);
    mask-image: linear-gradient(90deg, #000 3%, var(--calm) 14%, var(--calm) 48%, #000 72%);
  }

  .site-background.docs {
    --calm: rgb(0 0 0 / 0.15);

    -webkit-mask-image: linear-gradient(90deg, var(--calm) 74%, #000 90%);
    mask-image: linear-gradient(90deg, var(--calm) 74%, #000 90%);
  }
}

@media print {
  .site-background {
    display: none;
  }
}
</style>
