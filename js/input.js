(function (global) {
  "use strict";

  const HalcyonGame = (global.HalcyonGame = global.HalcyonGame || {});
  const CFG = HalcyonGame.CONFIG;

  HalcyonGame.Input = {
    keys: Object.create(null),
    justPressed: Object.create(null),
    mouse: {
      x: CFG.CANVAS_WIDTH / 2,
      y: CFG.CANVAS_HEIGHT / 2,
      down: false,
      rightDown: false,
      clicked: false,
      targetActive: false,
      targetX: 0,
      targetY: 0
    },

    init: function (canvas) {
      global.addEventListener("keydown", (e) => {
        const code = e.code;
        if (!this.keys[code]) {
          this.justPressed[code] = true;
        }
        this.keys[code] = true;
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(code) !== -1) {
          e.preventDefault();
        }
      });

      global.addEventListener("keyup", (e) => {
        this.keys[e.code] = false;
      });

      if (!canvas) return;

      const mapCoords = (evt) => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = CFG.CANVAS_WIDTH / rect.width;
        const scaleY = CFG.CANVAS_HEIGHT / rect.height;
        return {
          x: (evt.clientX - rect.left) * scaleX,
          y: (evt.clientY - rect.top) * scaleY
        };
      };

      canvas.addEventListener("mousemove", (evt) => {
        const pt = mapCoords(evt);
        this.mouse.x = pt.x;
        this.mouse.y = pt.y;
      });

      canvas.addEventListener("mousedown", (evt) => {
        const pt = mapCoords(evt);
        this.mouse.x = pt.x;
        this.mouse.y = pt.y;
        if (evt.button === 2) {
          this.mouse.rightDown = true;
        } else if (evt.button === 0) {
          this.mouse.down = true;
          this.mouse.clicked = true;
        }
      });

      canvas.addEventListener("mouseup", (evt) => {
        if (evt.button === 2) {
          this.mouse.rightDown = false;
        } else if (evt.button === 0) {
          this.mouse.down = false;
        }
      });

      canvas.addEventListener("contextmenu", (evt) => evt.preventDefault());
    },

    getMoveAxis: function () {
      let dx = 0;
      let dy = 0;
      if (this.keys.KeyW || this.keys.ArrowUp) dy -= 1;
      if (this.keys.KeyS || this.keys.ArrowDown) dy += 1;
      if (this.keys.KeyA || this.keys.ArrowLeft) dx -= 1;
      if (this.keys.KeyD || this.keys.ArrowRight) dx += 1;

      if (dx !== 0 || dy !== 0) {
        this.mouse.targetActive = false;
        const len = Math.hypot(dx, dy);
        return { x: dx / len, y: dy / len };
      }
      return { x: 0, y: 0 };
    },

    isDashing: function () {
      return Boolean(
        this.keys.ShiftLeft ||
        this.keys.ShiftRight ||
        this.keys.Space ||
        this.mouse.rightDown
      );
    },

    isVenting: function () {
      return Boolean(this.keys.KeyF);
    },

    consumePress: function (code) {
      if (this.justPressed[code]) {
        this.justPressed[code] = false;
        return true;
      }
      return false;
    },

    endFrame: function () {
      this.justPressed = Object.create(null);
      this.mouse.clicked = false;
    }
  };
})(window);
