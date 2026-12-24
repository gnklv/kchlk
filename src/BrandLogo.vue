<template>
  <span class="brand"
    ><span aria-hidden="true">KK</span> <span class="name">KCHLK</span></span
  >
</template>

<style scoped>
.brand {
  font: italic 800 1em/1 var(--font-display);
  letter-spacing: normal;
  white-space: nowrap;
  padding-right: 0.18em;
}
.brand [aria-hidden] {
  color: var(--accent);
  -webkit-text-stroke: 0.062em var(--accent-edge);
  paint-order: stroke fill;
  letter-spacing: -0.044em;
  margin-right: 0.12em;
}
@container (width < 3.9em) {
  .name {
    position: absolute;
    clip-path: inset(50%);
    width: 1px;
    overflow: hidden;
  }
}
</style>
