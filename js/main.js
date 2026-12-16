(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});

  HalcyonGame.Engine = {
    canvas: null,
    ctx: null,
    lastTime: 0,
    rafId: null,

    init: function () {
      this.canvas = document.getElementById("gameCanvas");
      if (!this.canvas) return;
      this.ctx = this.canvas.getContext("2d");
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop.bind(this));
    },

    loop: function (timestamp) {
      const rawDt = (timestamp - this.lastTime) / 1000;
      this.lastTime = timestamp;
      const dt = Math.min(rawDt, 0.05);

      if (typeof this.update === "function") {
        this.update(dt);
      }
      if (typeof this.render === "function") {
        this.render();
      }
      this.rafId = requestAnimationFrame(this.loop.bind(this));
    },

    update: function () {},
    render: function () {}
  };
})(window);
