/* Pointer-independent joystick model. Independent axes allow diagonal actions. */
(function (root) {
  'use strict';
  function createJoystick(onJump = () => {}) {
    const state = { left: false, right: false, down: false, up: false, x: 0, y: 0 };
    let owner = null;
    function move(pointerId, dx, dy, radius) {
      if (owner !== pointerId || radius <= 0 || ![dx,dy,radius].every(Number.isFinite)) return false;
      const distance = Math.hypot(dx,dy), scale = distance > radius ? radius/distance : 1;
      state.x = dx*scale/radius; state.y = dy*scale/radius;
      const up = state.y < -.35;
      state.left = state.x < -.25; state.right = state.x > .25; state.down = state.y > .35;
      const triggerJump = up && !state.up;
      state.up = up;
      if (triggerJump) onJump();
      return true;
    }
    function begin(pointerId, dx, dy, radius) {
      if (owner !== null) return false;
      owner = pointerId; move(pointerId,dx,dy,radius); return true;
    }
    function reset() {
      owner = null; Object.assign(state,{left:false,right:false,down:false,up:false,x:0,y:0});
    }
    function end(pointerId) { if (owner !== pointerId) return false; reset(); return true; }
    return { state, begin, move, end, reset };
  }
  const api = { createJoystick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SoloveyTouch = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
